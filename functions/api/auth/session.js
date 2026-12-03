import {
    invalidAuthResponse,
    getCookie,
    verifyUIDAndReturnID,
    verifySignature,
    extractJSON,
    isExpired,
    returnResponse
} from "../../../src/server/auth.js";

/**
 * Validate the signed session and return current staff details.
 * @param {{ env: Object<string, string>, request: Request }} context
 * @returns {Promise<Response>}
 */
export async function onRequestGet({ env, request }) {
    // 1. Retrieve session secret.
    const sessionSecret = env.SESSION_SECRET;
    //we have no need for discord here, all we are doing is just checking if our cookie is good

    // 2. Retrieve session cookie.
    //import our toys and verify them
    const sessionCookie = getCookie(request, "__Host-suricate_session");
    if(!sessionSecret){
        return invalidAuthResponse("Missing server config. try logging in again", 500);
    }
    if(!sessionCookie){
        return invalidAuthResponse("No cookie. log in again i guess.", 401);
    }
    //start looking for our data
    const splitted = sessionCookie.split(".");
    if (splitted.length !== 2 || !splitted[0] || !splitted[1]) {
        return invalidAuthResponse("Illegal cookie. how did u even get that?", 401);
    }
    const payload = splitted[0];
    const signature = splitted[1];
    // 4. Verify cryptographic signature.
    if(!( await verifySignature(payload, signature, sessionSecret))){
        return invalidAuthResponse("Unauthorized. Could not verify session", 401);
    }
    // 5. Decode and parse payload.
    const payloadJSON = extractJSON(payload);
    if(!payloadJSON) return invalidAuthResponse("Unauthorized. faulty cookie, could not extract", 401);
    // 6. Validate session expiration.
    if(isExpired(payloadJSON)){
        return invalidAuthResponse("Unauthorized. Session expired, log in again", 401);
    }
    // 7. Verify current staff authorization.
    const staffID = verifyUIDAndReturnID(payloadJSON.staffUID);
    // 8. Return authenticated staff information.
    //return id? idk maybe this one requires me to write infrastructure that this actually would allow access to
    if(!staffID) return invalidAuthResponse("Unauthorized. Your ID could not be verified. if you are staff, try logging in again or contacting Ahsan Mohammed");
    return returnResponse(staffID);
}