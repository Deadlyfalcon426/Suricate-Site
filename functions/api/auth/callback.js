import staff from "data/staff.json";

export async function onRequestGet({ env, request }) {
    // 1. Retrieve necessary environment variables.
    const clientId = env.DISCORD_CLIENT_ID;
    const redirectURL = env.DISCORD_REDIRECT_URL;
    const clientSecret = env.DISCORD_CLIENT_SECRET;
    const sessionSecret = env.DISCORD_SESSION_SECRET;
    // 2. Extract authorization code and state.
    
    // 3. Retrieve and validate the state cookie.

    // 4. Exchange authorization code for access token.

    // 5. Retrieve Discord user information.

    // 6. Verify staff authorization.
    const staffIDandUIDs = lookupStaffUIDs();
    // 7. Generate a signed session cookie.

    // 8. Clear the temporary state cookie.

    // 9. Redirect to the staff dashboard.
}

// Helper functions

function lookupStaffUIDs(){
    
    const staffMap = new Map();
    for(const member of staff.members){
        staffMap.set([member.UID, member.id]);
    }
    return staffMap;
}