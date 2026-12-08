import {
    verifySession,
    invalidAuthResponse
} from "../../src/server/auth.js";

interface Env {
    SESSION_SECRET: string;
}

export const onRequest: PagesFunction<Env> = async (context) => {
    // 1. Retrieve the request and environment variables.
    const request = context.request;
    const sessionSecret = context.env.SESSION_SECRET;
    // 2. Validate server configuration.
    if(!request || !sessionSecret) return invalidAuthResponse("Missing server config", 500);
    // 3. Verify the user's session.
    const staffID = await verifySession(request, sessionSecret);
    // 4. Redirect unauthenticated users to login.
    if(staffID===401) return invalidAuthResponse("Authentication failed", 401);
    // 5. Reject authenticated but unauthorized users.
    if(staffID===403) return invalidAuthResponse("Forbidden. contact Ahsan Mohammed if this seems wrong", 403);
    //extra guard against idiots
    if(typeof staffID !== "string" || !staffID) return invalidAuthResponse("We messed up the code. Please let Ahsan Mohammed know", 500);
    // 6. Allow authorized users to access the requested resource.
    const oldResponse = await context.next();
    const newResponse = new Response(oldResponse.body, oldResponse);
    newResponse.headers.set("Cache-Control", "private, no-store");
    return newResponse;
    //🤣🤣🤣
};