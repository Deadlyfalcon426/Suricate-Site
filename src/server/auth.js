import staff from "../../data/staff.json";
import { ErrorDocument } from "../components/ErrorDocument.tsx";
import { renderToString } from "react-dom/server";
import { createElement } from "react";
import browserScript from "../../.suricate-generated/browser-script.js";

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

/**
 * @typedef {Object} SessionPayload
 * @property {string} staffUID
 * @property {number} expiresAt
 */

/**
 * Create a error response with chosen message and html status code
 * @param {string} [msg]
 * @param {number} [status]
 * @returns {Response}
 */
export function invalidAuthResponse(msg, status) {
    if(!status) status=400;
    if(!msg) msg="Invalid Authentication Request";
    const page = createElement(ErrorDocument, {
        status: status,
        message: msg,
        browserScript: browserScript
    });
    //above is a react comp so we gotta like make it into html
    const html = "<!doctype html>\n" + renderToString(page);
    return new Response(html, {
        status: status,
        headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store"
        }
    });
}

/**
 * Read a cookie, returning null if it is missing or duplicated.
 * @param {Request} request
 * @param {string} cookieName
 * @returns {string|null}
 */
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
    if(cookieFound && typeof theChosenCookie === "string"){
        return theChosenCookie;
    }
    return null;
}

/**
 * Encode bytes as unpadded URL-safe base64.
 * @param {Uint8Array} bytes
 * @returns {string}
 */
export function base64UrlEncode(bytes) {
    return btoa(String.fromCharCode(...bytes))
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replaceAll("=", "");
}

/**
 * Decode URL-safe base64, returning null for invalid input.
 * @param {unknown} encoded
 * @returns {Uint8Array<ArrayBuffer>|null}
 */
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

/**
 * Create a signed session cookie that expires in one hour.
 * @param {string} staffUID
 * @param {string} sessionSecret
 * @returns {Promise<string>}
 */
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

/**
 * Find the staff ID for a Discord UID, or return null.
 * @param {*} staffUID
 * @returns {string|null}
 */
export function verifyUIDAndReturnID(staffUID) {
    if (typeof staffUID !== "string" || !staffUID) return null;

    for (const [staffId, member] of Object.entries(staff)) {
        if (member.UID === staffUID) return staffId;
    }

    return null;
}

/**
 * Return a cookie header that clears the staff session.
 * @returns {string}
 */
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

/**
 * Decode a payload as a JSON object or array, or return null.
 * @param {string} encodedPayload
 * @returns {SessionPayload|null}
 */
export function extractJSON(encodedPayload){
    const textDecoder = new TextDecoder();
    const base64Payload = base64UrlDecode(encodedPayload);
    if(base64Payload === null) return null;
    const str = textDecoder.decode(base64Payload);
    try {
        const parsed = JSON.parse(str);

        if (!parsed || typeof parsed.staffUID !== "string" || !parsed.staffUID || !Number.isFinite(parsed.expiresAt)) {
            return null;
        }
        return parsed;
    } catch {
        return null;
    }
}

/**
 * Treat missing or invalid expiration timestamps as expired.
 * @param {SessionPayload|null} payloadJSON
 * @returns {boolean}
 */
export function isExpired(payloadJSON){
    if (!payloadJSON || !payloadJSON.expiresAt|| !Number.isFinite(payloadJSON.expiresAt)) return true;

    return Date.now() >= payloadJSON.expiresAt;
}

/**
 * Return current staff details, or a forbidden response for an unknown ID.
 * @param {string} staffID
 * @returns {Response}
 */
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
    const member = staff[/** @type {keyof typeof staff} */ (staffID)];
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

/**
 * Validate a session and return the authenticated staff ID.
 * @param {Request} request
 * @param {string} sessionSecret
 * @returns {Promise<string|401|403>}
 */
export async function verifySession(request, sessionSecret) {
    // 1. Retrieve the session cookie.
    const cookie = getCookie(request, "__Host-suricate_session");
    if(!cookie){
        return 401;
    }
    // 2. Validate and separate the token components.
    const cookieCrumbs = cookie.split(".");
    if (cookieCrumbs.length !== 2 || !cookieCrumbs[0] || !cookieCrumbs[1]) {
        return 401;
    }
    const payload = cookieCrumbs[0];
    const signature = cookieCrumbs[1];
    // 3. Verify the cryptographic signature.
    if(!( await verifySignature(payload, signature, sessionSecret))){
        return 401;
    }else{
        //continue on!
    }
    // 4. Decode and parse the payload.
    const payloadJSON = extractJSON(payload);
    if(!payloadJSON) return 401;
    // 5. Validate session expiration
    if(isExpired(payloadJSON)) return 401;
    // 6. Verify current staff authorization.
    const staffID = verifyUIDAndReturnID(payloadJSON.staffUID);
    if(!staffID) return 403;
    // cheers
    return staffID;
}