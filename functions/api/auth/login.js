export async function onRequestGet({ env }) {//so an async function will be given the env? and then 
    // 1. Retrieve necessary environment variables.
    const clientId = env.DISCORD_CLIENT_ID;
    const redirectURL = env.DISCORD_REDIRECT_URL;
    //client secret is for later, in auth/callback.js
    //we save session secret for session cookie creation, in probably auth/callback.js
    //test to see if its working
    if (!clientId || !redirectURL) {
        console.error("Missing Discord OAuth configuration");
        return new Response("Missing OAuth configuration", {status: 500});
    }
    // 2. Generate a random OAuth state value.
    const state = generateState();
    // 3. Construct the Discord authorization URL.
    const url = generateURL(clientId, redirectURL, state);
    // 4. Create a temporary state cookie.
    const cookie = generateStateCookie(state);
    // 5. Return a redirect response to Discord.
    return createResponse(url, cookie);
}

//helper functions

function generateState(){
    //allocate space
    const bytes = new Uint8Array(32);
    //get a bunch of random bytes
    crypto.getRandomValues(bytes);
    //convert to hexadecimal
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function generateURL(clientId, redirectURL, state){
    const url = new URL("https://discord.com/oauth2/authorize");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("redirect_uri", redirectURL);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", "identify");
    url.searchParams.set("state", state);
    return url.toString();
}

function generateStateCookie(state){
    return `oauth_state=${state}; HttpOnly; Secure; SameSite=Lax; Max-Age=600; Path=/api/auth`;
}

function createResponse(url, cookie){
    return new Response(null, {
        status: 302,
        headers: {
            "Location": url,
            "Cache-Control": "no-store",
            "Set-Cookie": cookie
        }
    });
}