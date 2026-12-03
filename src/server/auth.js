import staff from "../../data/staff.json";
/*
import {
    invalidAuthResponse,
    getCookie,
    verifyUIDAndReturnID,
    base64UrlEncode, //this one is a helper for gen session cookie function, so might not need it
    base64UrlDecode,
    generateSessionCookie,
    verifySignature
} from "../../../src/server/auth.js";
*/

export function invalidAuthResponse(msg = "Invalid Authentication Request",status = 400){
    return new Response(msg, {
        status: status, 
        headers: {
            "Cache-Control": "no-store"
        }
    });
}

export function getCookie(request, cookieName){
    const cookieArrayString = request.headers.get("Cookie");
    if (!cookieArrayString) return null;
    const cookieArray = cookieArrayString.split(";");
    let cookieFound = false;
    let theChosenCookie;
    for(const cookie of cookieArray){
        const cookie2 = cookie.trim();
        if(cookie2.startsWith(cookieName+"=")){
            if(!cookieFound){
                theChosenCookie = cookie2.slice(cookieName.length+1);
                cookieFound = true;
            } else{
                return null;
            }
            
        }
    }
    if(cookieFound){
        return theChosenCookie;
    }
    return null;
}

export function base64UrlEncode(bytes) {
    return btoa(String.fromCharCode(...bytes))
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replaceAll("=", "");
}

export function base64UrlDecode(encoded){
    if (typeof encoded !== "string" || !/^[A-Za-z0-9_-]+$/.test(encoded)) return null;
    if (encoded.length % 4 === 1) return null;

    const length = Math.ceil(encoded.length / 4) * 4;
    const replacementsUndone = encoded.replaceAll("-", "+").replaceAll("_", "/").padEnd(length, "=");
    try{
        return Uint8Array.from(atob(replacementsUndone), char => char.charCodeAt(0));
    } catch {
        return null;
    }
}

export async function generateSessionCookie(staffUID, sessionSecret) {
    // 1. Construct the session payload.
    const expiresAt=Date.now()+ 3600000;
    const payload = {
        staffUID: staffUID,
        expiresAt: expiresAt
    }
    // 2. Serialize and encode the payload.
    const serialized = JSON.stringify(payload);
    const encoder = new TextEncoder();
    const encodedPayload = base64UrlEncode(encoder.encode(serialized));
    const payloadBytes = encoder.encode(encodedPayload);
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
        payloadBytes
    );
    // 5. Encode the signature.
    const signatureBytes = new Uint8Array(signature);//turn binary slop into numbers
    const encodedSignature = base64UrlEncode(signatureBytes);//turn numbers into characters
    // 6. Combine the payload and signature.
    const token = encodedPayload+"."+encodedSignature;
    // 7. Return the formatted cookie.
    return `__Host-suricate_session=${token}; HttpOnly; Secure; SameSite=Lax; Max-Age=3600; Path=/`;
}

export function verifyUIDAndReturnID(staffUID) {
    if (typeof staffUID !== "string" || !staffUID) return null;

    for (const [staffId, member] of Object.entries(staff)) {
        if (member.UID === staffUID) return staffId;
    }

    return null;
}

export function deleteSessionCookie() {
    return "__Host-suricate_session=; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Path=/";
}

/**
 * @param {string} encodedPayload
 * @param {string} signatureEncoded
 * @param {string} sessionSecret
 * @returns {Promise<boolean>}
 */
export async function verifySignature(encodedPayload, signatureEncoded, sessionSecret) {
    const textEncoder = new TextEncoder();
    const payloadBytes = textEncoder.encode(encodedPayload);
    const signatureBytes = base64UrlDecode(signatureEncoded);
    if(!signatureBytes) return false;
    //import key
    const key = await crypto.subtle.importKey(
        "raw",
        textEncoder.encode(sessionSecret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign", "verify"]
    );
    // is signature valid?
    return await crypto.subtle.verify(
        "HMAC",
        key,
        signatureBytes,
        payloadBytes
    );
}

export function extractJSON(encodedPayload){
    const textDecoder = new TextDecoder();
    const base64Payload = base64UrlDecode(encodedPayload);
    if(base64Payload === null) return null;
    const str = textDecoder.decode(base64Payload);
    if(!isJsonString(str)){
        return null;
    }
    return JSON.parse(str);
}

function isJsonString(str) {
  if (typeof str !== 'string') return false;
  try {
    const parsed = JSON.parse(str);
    return typeof parsed === 'object' && parsed !== null;
  } catch (e) {
    return false;
  }
}


export function isExpired(payloadJSON){
    if (!payloadJSON || !Number.isFinite(payloadJSON.expiresAt)) return true;

    return Date.now() >= payloadJSON.expiresAt;
}

export function returnResponse(staffID){
    if(!Object.hasOwn(staff, staffID)){
        return Response.json({
            authenticated: false
        }, {
            status: 403,
            headers: {
                "Cache-Control": "no-store"
            }
        });
    }
    const member = staff[staffID];
    return Response.json({
        authenticated: true,
        staffId: staffID,
        name: member.name,
        roles: member.roles
    }, {
        headers: {
            "Cache-Control": "no-store"
        }
    })
}
