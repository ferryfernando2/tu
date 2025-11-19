const http = require('http');

async function makeRequest(method, url, body = null) {
    return new Promise((resolve, reject) => {
        try {
            const urlObj = new URL(url);
            const options = {
                hostname: urlObj.hostname,
                port: urlObj.port,
                path: urlObj.pathname + urlObj.search,
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-id': 'testuser'
                }
            };
            
            const req = http.request(options, (res) => {
                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => {
                    try {
                        const parsed = data ? JSON.parse(data) : null;
                        resolve({ status: res.statusCode, body: parsed, raw: data });
                    } catch (e) {
                        resolve({ status: res.statusCode, body: null, raw: data });
                    }
                });
            });
            
            req.on('error', (err) => {
                console.error('Request error:', err.message);
                reject(err);
            });
            
            if (body) req.write(JSON.stringify(body));
            req.end();
        } catch (err) {
            console.error('Setup error:', err.message);
            reject(err);
        }
    });
}

async function test() {
    console.log('🧪 Testing Delete Video and Follow...\n');
    
    try {
        // Test 1: Get feed
        console.log('1️⃣ Fetching feed...');
        const feedRes = await makeRequest('GET', 'http://localhost:8080/feed/for-you?limit=5');
        console.log(`   Status: ${feedRes.status}`);
        
        let videos = feedRes.body?.feed || feedRes.body?.videos || feedRes.body || [];
        if (!Array.isArray(videos)) videos = [];
        console.log(`   Videos found: ${videos.length}`);
        
        if (videos.length > 0) {
            const video = videos[0];
            console.log(`   Sample video ID: ${video.id || video.videoId}`);
            console.log(`   Owner ID: ${video.userId || video.user || 'unknown'}`);
        }
        
        // Test 2: Follow user
        console.log('\n2️⃣ Testing follow...');
        const followRes = await makeRequest('POST', 'http://localhost:8080/users/testuser/contacts', 
            { contactId: 'otheruser' }
        );
        console.log(`   Status: ${followRes.status}`);
        console.log(`   Response: ${followRes.raw}`);
        
        // Test 3: Get contacts
        console.log('\n3️⃣ Getting contacts...');
        const contactsRes = await makeRequest('GET', 'http://localhost:8080/users/testuser/contacts');
        console.log(`   Status: ${contactsRes.status}`);
        const contacts = Array.isArray(contactsRes.body) ? contactsRes.body : [];
        console.log(`   Contacts: ${contacts.length}`);
        
    } catch (err) {
        console.error('❌ Error:', err.message);
    }
}

test();
