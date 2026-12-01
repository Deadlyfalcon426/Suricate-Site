import staff from "../../../data/staff.json";

const staffIDandUIDs = lookupStaffUIDs();//for part 6

export async function onRequestGet({ env, request }) {
    // 1. Retrieve necessary environment variables.
    const clientId = env.DISCORD_CLIENT_ID;
    const redirectURL = env.DISCORD_REDIRECT_URL;
    const clientSecret = env.DISCORD_CLIENT_SECRET;
    const sessionSecret = env.SESSION_SECRET;
    if (!clientId || !redirectURL || !clientSecret || !sessionSecret) {
        console.error("Missing Discord OAuth configuration");
        return invalidAuthResponse("Authentication unavailable", 500);
    }
    // 2. Extract authorization code and state.
    const url = new URL(request.url);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    // 3. Retrieve and validate the state cookie.
    const cookieState = getCookie(request, "oauth_state");
    if(cookieState==null){
        return invalidAuthResponse();
    }
    if(!isValidState(code, state, cookieState)){
        return invalidAuthResponse();
    }
    // 4. Exchange authorization code for access token.
    const accessToken = await exchangeCodeForToken(clientId, clientSecret, redirectURL, code);
    if(!accessToken){
        return invalidAuthResponse("Discord authentication failed");
    }
    // 5. Retrieve Discord user information.
    const staffUID = await getDiscordUser(accessToken);
    if(!staffUID){
        return invalidAuthResponse("Failed to retrieve user info");
    }
    // 6. Verify staff authorization.
    const staffID = verifyAndReturnID(staffUID);
    if(!staffID){
        return invalidAuthResponse("User is not part of staff list. If it should be otherwise, contact Ahsan Mohammed", 403);
    }
    // 7. Generate a signed session cookie.
    const sessionCookie = await generateSessionCookie(staffID, sessionSecret);
    // 8. Clear the temporary state cookie.
    const invalidCookieState = deleteCookieState();
    // 9. Redirect to the staff dashboard.
    return generateFinalResponse(sessionCookie, invalidCookieState);
}

// Helper functions

function lookupStaffUIDs(){
    
    const staffMap = new Map();
    for(const member of staff.members){
        staffMap.set(member.UID, member.id);
    }
    return staffMap;
}

function getCookie(request, cookieName){
    const cookieArrayString = request.headers.get("Cookie");
    if (!cookieArrayString) return null;
    const cookieArray = cookieArrayString.split(";");
    for(const cookie of cookieArray){
        const cookie2 = cookie.trim();
        if(cookie2.startsWith(cookieName+"=")){
            return cookie2.slice(cookieName.length+1);
        }
    }
    return null;
}

function isValidState(code, urlState, cookieState){
    return !!code && !!urlState && !!cookieState && cookieState===urlState;
}

function invalidAuthResponse(msg = "Invalid Authentication Request",status = 400){
    return new Response(msg, {
        status: status, 
        headers: {
            "Cache-Control": "no-store"
        }
    });
}

async function exchangeCodeForToken(clientId, clientSecret, redirectURL, code) {
    // Construct request body.
    const endpoint = "https://discord.com/api/oauth2/token";
    const data = {
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "authorization_code",
        code: code,
        redirect_uri: redirectURL
    };
    // Send POST request.
    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: new URLSearchParams(data)
        });

        if(!response.ok){
            throw new Error(`HTTP error! Status: ${response.status}`);
        }

        //return access thingy 
        const result = await response.json();
        return result.access_token ?? null;
    } catch (error){
        return null;
    }
}

async function getDiscordUser(accessToken) {
    // Define endpoint.
    const endpoint = "https://discord.com/api/v10/users/@me";
    //no request body
    try{
        // Send GET request with authorization header.
        const response = await fetch(endpoint, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${accessToken}`
            }
        });
        // Check HTTP response status.
        if(!response.ok){
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        const result = await response.json();
        return result.id ?? null;
    } catch(error){
        return null;
    }
}

function verifyAndReturnID(staffUID){
    if(!staffIDandUIDs.has(staffUID)){
        return null;
    }else{
        return staffIDandUIDs.get(staffUID);
    }
}

async function generateSessionCookie(staffID, sessionSecret) {
    // 1. Construct the session payload.
    const expiresAt = Date.now()+ 3600000;
    const payload = {
        staffId: staffID,
        expiresAt: expiresAt
    }
    // 2. Serialize and encode the payload.
    const serialized = JSON.stringify(payload);
    const encoder = new TextEncoder();
    const encodedPayload = base64UrlEncode(encoder.encode(serialized));
    const bytes = encoder.encode(encodedPayload);
    // 3. Import the secret as a cryptographic key.
    const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(sessionSecret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign", "verify"]
    );
    // 4. Generate an HMAC signature.
    const signature = await crypto.subtle.sign(
        "HMAC",
        key,
        bytes
    );
    // 5. Encode the signature.
    const signatureBytes = new Uint8Array(signature);//turn binary slop into numbers
    const encodedSignature = base64UrlEncode(signatureBytes);//turn numbers into characters
    // 6. Combine the payload and signature.
    const token = encodedPayload+"."+encodedSignature;
    // 7. Return the formatted cookie.
    return `__Host-suricate_session=${token}; HttpOnly; Secure; SameSite=Lax; Max-Age=3600; Path=/`;
}

function base64UrlEncode(bytes) {
    return btoa(String.fromCharCode(...bytes))
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replaceAll("=", "");
}

function deleteCookieState(){
    return `oauth_state=; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Path=/api/auth`;
}

function generateFinalResponse(sessionCookie, invalidCookieState){
    const headers = new Headers();

    headers.set("Location", "/staff/dashboard");
    headers.set("Cache-Control", "no-store");
    headers.append("Set-Cookie", invalidCookieState);
    headers.append("Set-Cookie", sessionCookie);

    return new Response(null,{
        status:302,
        headers: headers
    });
}