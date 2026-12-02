import staff from "../../data/staff.json";
/*
import {
    invalidAuthResponse,
    getCookie,
    lookupStaffUIDs,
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
    for(const cookie of cookieArray){
        const cookie2 = cookie.trim();
        if(cookie2.startsWith(cookieName+"=")){
            return cookie2.slice(cookieName.length+1);
        }
    }
    return null;
}

export function lookupStaffUIDs(){
    
    const staffMap = new Map();
    for(const member of staff.members){
        staffMap.set(member.UID, member.id);
    }
    return staffMap;
}

export function base64UrlEncode(bytes) {
    return btoa(String.fromCharCode(...bytes))
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replaceAll("=", "");
}

export function base64UrlDecode(encoded){
    if(!encoded){
        return null;
    }
    if (encoded.length % 4 === 1) {
        return null;
    }
    const length = Math.ceil(encoded.length / 4) * 4;
    const replacementsUndone = encoded.replaceAll("-", "+").replaceAll("_", "/").padEnd(length, "=");
    return Uint8Array(atob(replacementsUndone));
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

export function verifyUIDAndReturnID(staffUID, staffMap = lookupStaffUIDs()) {
    return staffMap.get(staffUID) ?? null;
}

export function deleteSessionCookie() {
    return "__Host-suricate_session=; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Path=/";
}

export async function verifySignature(encodedPayload, signatureEncoded, sessionSecret) {
    const textEncoder = new TextEncoder();
    const payloadBytes = textEncoder.encode(encodedPayload);
    const signatureBytes = base64UrlDecode(signatureEncoded);
    // is signature valid?
    return await crypto.subtle.verify(
        "HMAC",
        sessionSecret,
        payloadBytes,
        signature
    );
}

export function extractJSON(encodedPayload){
    const textDecoder = new TextDecoder();
    return JSON.parse(textDecoder.decode(base64UrlDecode(encodedPayload)));
}


export function isExpired(payloadJSON){
    
}

