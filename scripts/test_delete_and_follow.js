const http = require('http');
const https = require('https');

// Test configuration
const SERVER_HOST = 'http://localhost:8080';
const TEST_USER_1 = 'user1';
const TEST_USER_2 = 'user2';

async function makeRequest(method, url, body = null, headers = {}) {
    return new Promise((resolve, reject) => {
        const isHttps = url.startsWith('https');
        const client = isHttps ? https : http;
        const urlObj = new URL(url);
        
        const options = {
            hostname: urlObj.hostname,
            port: urlObj.port || (isHttps ? 443 : 80),
            path: urlObj.pathname + urlObj.search,
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'x-user-id': TEST_USER_1,
                ...headers
            }
        };
        
        const req = client.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const parsed = data ? JSON.parse(data) : {};
                    resolve({ status: res.statusCode, data: parsed, raw: data });
                } catch (e) {
                    resolve({ status: res.statusCode, data: null, raw: data });
                }
            });
        });
        
        req.on('error', reject);
        if (body) req.write(JSON.stringify(body));
        req.end();
    });
}

async function test() {
    console.log('🧪 Testing Delete Video and Follow...\n');
    
    try {
        // Test 1: Get feed to find a video
        console.log('1️⃣ Fetching feed to find a video...');
        const feedRes = await makeRequest('GET', `${SERVER_HOST}/feed/for-you?userId=${TEST_USER_1}&limit=5`);
        if (feedRes.status !== 200) {
            console.log('❌ Failed to fetch feed:', feedRes.status);
            return;
        }
        
        let videos = feedRes.data.feed || feedRes.data.videos || feedRes.data || [];
        if (!Array.isArray(videos)) videos = [videos].filter(v => v);
        
        console.log(`✅ Got ${videos.length} videos`);
        
        if (videos.length > 0) {
            const video = videos[0];
            const videoId = video.id || video.videoId;
            const ownerUserId = video.userId || video.user || video.uploaderId;
            
            console.log(`   Video ID: ${videoId}, Owner: ${ownerUserId}`);
            
            // Test 2: Try to delete video (should fail - wrong user)
            console.log('\n2️⃣ Attempting to delete video as wrong user...');
            const deleteFailRes = await makeRequest('DELETE', `${SERVER_HOST}/videos/${videoId}`, {});
            console.log(`   Status: ${deleteFailRes.status} (${deleteFailRes.status !== 200 ? '✅ correctly failed' : '❌ should have failed'})`);
            console.log(`   Response: ${JSON.stringify(deleteFailRes.data)}`);
            
            // Test 3: Delete video as owner
            console.log('\n3️⃣ Attempting to delete video as owner...');
            const deleteRes = await makeRequest('DELETE', `${SERVER_HOST}/videos/${videoId}`, {}, { 'x-user-id': ownerUserId });
            console.log(`   Status: ${deleteRes.status}`);
            console.log(`   Response: ${JSON.stringify(deleteRes.data)}`);
            
            if (deleteRes.status === 200) {
                console.log('   ✅ Delete successful');
            }
        }
        
        // Test 4: Follow user
        console.log('\n4️⃣ Testing follow functionality...');
        const followRes = await makeRequest('POST', `${SERVER_HOST}/users/${TEST_USER_1}/contacts`, 
            { contactId: TEST_USER_2 },
            { 'x-user-id': TEST_USER_1 }
        );
        console.log(`   Status: ${followRes.status}`);
        console.log(`   Response: ${JSON.stringify(followRes.data)}`);
        
        if (followRes.status === 200 || followRes.status === 409) {
            console.log('   ✅ Follow endpoint working');
        } else {
            console.log('   ❌ Follow failed unexpectedly');
        }
        
        // Test 5: Get contacts
        console.log('\n5️⃣ Fetching contacts list...');
        const contactsRes = await makeRequest('GET', `${SERVER_HOST}/users/${TEST_USER_1}/contacts`, null, { 'x-user-id': TEST_USER_1 });
        console.log(`   Status: ${contactsRes.status}`);
        const contacts = Array.isArray(contactsRes.data) ? contactsRes.data : contactsRes.data.contacts || [];
        console.log(`   Contacts count: ${contacts.length}`);
        if (contacts.length > 0) {
            console.log(`   ✅ Contacts loaded: ${contacts.map(c => c.username || c.id).join(', ')}`);
        }
        
    } catch (err) {
        console.error('❌ Test error:', err.message);
    }
}

test();
