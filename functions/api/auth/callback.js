import {
    invalidAuthResponse,
    getCookie,
    verifyUIDAndReturnID,
    generateSessionCookie
} from "../../../src/server/auth.js";

/**
 * Complete Discord OAuth and issue a session cookie for authorized staff.
 * @param {{ env: Object<string, string>, request: Request }} context
 * @returns {Promise<Response>}
 */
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
    if(!code) return invalidAuthResponse("Discord's fault i bet");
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
    const staffID = verifyUIDAndReturnID(staffUID);
    if(!staffID){
        return invalidAuthResponse("User is not part of staff list. If it should be otherwise, contact Ahsan Mohammed", 403);
    }
    // 7. Generate a signed session cookie.
    const sessionCookie = await generateSessionCookie(staffUID, sessionSecret);
    // 8. Clear the temporary state cookie.
    const invalidCookieState = deleteCookieState();
    // 9. Redirect to the staff dashboard.
    return generateFinalResponse(sessionCookie, invalidCookieState);
}

// Helper functions


/**
 * Require an authorization code and matching, nonempty state values.
 * @param {string|null} code
 * @param {string|null} urlState
 * @param {string|null} cookieState
 * @returns {boolean}
 */
function isValidState(code, urlState, cookieState){
    return !!code && !!urlState && !!cookieState && cookieState===urlState;
}

/**
 * Exchange an OAuth code for an access token, returning null on failure.
 * @param {string} clientId
 * @param {string} clientSecret
 * @param {string} redirectURL
 * @param {string} code
 * @returns {Promise<string|null>}
 */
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

/**
 * Fetch the Discord user ID, returning null on failure.
 * @param {string} accessToken
 * @returns {Promise<string|null>}
 */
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

/**
 * Return a cookie header that clears the OAuth state.
 * @returns {string}
 */
function deleteCookieState(){
    return `oauth_state=; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Path=/api/auth`;
}

/**
 * Redirect to the dashboard while setting session and state cookies.
 * @param {string} sessionCookie
 * @param {string} invalidCookieState
 * @returns {Response}
 */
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