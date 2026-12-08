import {
    deleteSessionCookie,
    invalidAuthResponse
} from "../../../src/server/auth.js";

export function onRequestPost({ request }: { request: Request }): Response {
    // 1. Retrieve the request's origin.
    const requestOrigin = request.headers.get("Origin");
    const destinationOrigin = new URL(request.url).origin;
    // 2. Validate that the request came from our website.
    if(requestOrigin!=="https://projectsuricate.studio" || requestOrigin!==destinationOrigin){
        return invalidAuthResponse("", 403);
    }
    // 3. Generate the expired session cookie.
    const evilCookie = deleteSessionCookie();
    // 4. Construct the response headers.
    const headers = new Headers();
    headers.set("Set-Cookie", evilCookie);
    headers.set("Location", "/");
    headers.set("Cache-Control", "no-store");
    // 5. Return a redirect response.
    return new Response(null, {
        status: 303,
        headers: headers
    });
}