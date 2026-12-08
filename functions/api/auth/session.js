import {
    invalidAuthResponse,
    verifySession,
    returnResponse
} from "../../../src/server/auth.js";

/**
 * Validate the signed session and return current staff details.
 * @param {{ env: Object<string, string>, request: Request }} context
 * @returns {Promise<Response>}
 */
export async function onRequestGet({ env, request }) {
    const sessionSecret = env.SESSION_SECRET;
    if(!sessionSecret) return invalidAuthResponse("Missing server configuration", 500);

    const staffID = await verifySession(request, sessionSecret);

    if (typeof staffID == "string") return returnResponse(staffID);

    if(staffID === 403){
        return invalidAuthResponse("Forbidden resource, if incorrect contact Ahsan Mohammed", 403);
    }else{
        return invalidAuthResponse("Unauthenticated, could be bad cookie or discord error.", 401);
    }
}