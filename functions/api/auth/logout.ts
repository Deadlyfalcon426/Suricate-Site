import {
    deleteSessionCookie,
    invalidAuthResponse
} from "../../../src/server/auth.js";

export function onRequestPost({ request }: { request: Request }): Response {
    // 1. Retrieve the request's origin.
    const requestOrigin = request.headers.get("Origin");
    const destinationOrigin = new URL(request.url).origin;
    // 2. Validate that the request came from our website.

    // 3. Generate the expired session cookie.

    // 4. Construct the response headers.

    // 5. Return a redirect response.
    return new Response();
}