import {
    invalidAuthResponse,
    getCookie,
    lookupStaffUIDs,
    verifyUIDAndReturnID,
    base64UrlEncode, //this one is a helper for below function, so might not need it
    generateSessionCookie,
    verifySignature,
    extractJSON,
    isExpired,
    returnResponse
} from "../../../src/server/auth.js";

export async function onRequestGet({ env, request }) {
    // 1. Retrieve session secret.
    const sessionSecret = env.SESSION_SECRET;
    //we have no need for discord here, all we are doing is just checking if our cookie is good

    // 2. Retrieve session cookie.
    //import our toys and verify them
    const sessionCookie = getCookie(request, "__Host-suricate_session");
    if(!sessionCookie || !sessionSecret || sessionCookie===sessionSecret){
        return invalidAuthResponse("Missing server config. try logging in again", 500);
    }
    //start looking for our data
    const splitted = sessionCookie.split(".");
    if(splitted.length !== 2){
        return invalidAuthResponse("Illegal cookie", 401);
    }
    const payload = splitted[0];
    const signature = splitted[1];
    // 4. Verify cryptographic signature.
    if(!( await verifySignature(payload, signature))){
        return invalidAuthResponse("Unauthorized. Could not verify session", 401);
    }
    // 5. Decode and parse payload.
    const payloadJSON = extractJSON(payload);
    // 6. Validate session expiration.
    if(isExpired(payloadJSON)){
        return invalidAuthResponse("Unauthorized. Session expired, log in again", 401);
    }
    // 7. Verify current staff authorization.
    const staffID = verifyUIDAndReturnID(payloadJSON.staffUID);
    // 8. Return authenticated staff information.
    //return id? idk maybe this one requires me to write infrastructure that this actually would allow access to
    return returnResponse(staffUID);
}

// Helper functions