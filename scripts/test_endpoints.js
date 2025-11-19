const http = require('http');

function test() {
    console.log('Testing...\n');
    
    // Test 1: Feed
    console.log('1️⃣ Testing /feed/for-you');
    const req1 = http.get('http://localhost:8080/feed/for-you', {
        headers: { 'x-user-id': 'testuser' }
    }, (res) => {
        console.log(`   Status: ${res.statusCode}`);
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
            try {
                const parsed = JSON.parse(data);
                const videos = parsed.feed || parsed.videos || parsed || [];
                const count = Array.isArray(videos) ? videos.length : 0;
                console.log(`   Videos in feed: ${count}`);
                
                if (Array.isArray(videos) && videos.length > 0) {
                    const v = videos[0];
                    console.log(`   First video: ${v.id || v.videoId}`);
                    console.log(`   Owner: ${v.userId || v.user}`);
                }
            } catch (e) {
                console.log(`   Error parsing: ${e.message}`);
            }
            
            // Test 2: Follow
            console.log('\n2️⃣ Testing follow (POST /users/testuser/contacts)');
            const followData = JSON.stringify({ contactId: 'otheruser' });
            const req2 = http.request('http://localhost:8080/users/testuser/contacts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-id': 'testuser',
                    'Content-Length': Buffer.byteLength(followData)
                }
            }, (res) => {
                console.log(`   Status: ${res.statusCode}`);
                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => {
                    console.log(`   Response: ${data.substring(0, 100)}`);
                    
                    // Test 3: Get contacts
                    console.log('\n3️⃣ Testing GET /users/testuser/contacts');
                    const req3 = http.get('http://localhost:8080/users/testuser/contacts', {
                        headers: { 'x-user-id': 'testuser' }
                    }, (res) => {
                        console.log(`   Status: ${res.statusCode}`);
                        let data = '';
                        res.on('data', chunk => data += chunk);
                        res.on('end', () => {
                            try {
                                const contacts = JSON.parse(data);
                                const count = Array.isArray(contacts) ? contacts.length : 0;
                                console.log(`   ✅ Contact list count: ${count}`);
                            } catch (e) {
                                console.log(`   ❌ Error parsing: ${e.message}`);
                            }
                            console.log('\n✅ All tests completed!');
                        });
                    });
                    req3.on('error', err => console.error('Request 3 error:', err.message));
                });
            });
            req2.write(followData);
            req2.on('error', err => console.error('Request 2 error:', err.message));
            req2.end();
        });
    });
    req1.on('error', err => console.error('Request 1 error:', err.message));
}

test();
