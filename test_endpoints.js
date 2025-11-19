const http = require('http');

const baseUrl = 'http://127.0.0.1:8080';

async function test() {
    try {
        console.log('Testing /feed/for-you endpoint...');
        
        // Test feed endpoint
        const feedUrl = `${baseUrl}/feed/for-you?limit=10`;
        console.log('URL:', feedUrl);
        
        const response = await new Promise((resolve, reject) => {
            http.get(feedUrl, (res) => {
                let data = '';
                res.on('data', chunk => { data += chunk; });
                res.on('end', () => {
                    resolve({
                        statusCode: res.statusCode,
                        headers: res.headers,
                        body: data
                    });
                });
            }).on('error', reject);
        });
        
        console.log('Status:', response.statusCode);
        console.log('Headers:', response.headers);
        
        if (response.statusCode === 200) {
            const parsed = JSON.parse(response.body);
            console.log('Response:', JSON.stringify(parsed, null, 2));
        } else {
            console.log('Body:', response.body);
        }
        
        // Test static file
        console.log('\n\nTesting /uploads/statuses/test_video.mp4...');
        const fileUrl = `${baseUrl}/uploads/statuses/test_video.mp4`;
        
        const fileResponse = await new Promise((resolve, reject) => {
            http.get(fileUrl, (res) => {
                let size = 0;
                res.on('data', chunk => { size += chunk.length; });
                res.on('end', () => {
                    resolve({
                        statusCode: res.statusCode,
                        headers: res.headers,
                        size: size
                    });
                });
            }).on('error', reject);
        });
        
        console.log('Status:', fileResponse.statusCode);
        console.log('Content-Type:', fileResponse.headers['content-type']);
        console.log('Content-Length:', fileResponse.headers['content-length']);
        console.log('Downloaded bytes:', fileResponse.size);
        
    } catch (error) {
        console.error('Error:', error.message);
    }
}

test();
