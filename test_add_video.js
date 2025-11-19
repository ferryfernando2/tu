const DatabaseHandler = require('./database/handler');

async function test() {
    try {
        // Initialize DB
        const db = new DatabaseHandler();
        await db.init();
        
        console.log('Database initialized');
        
        // Test user ID
        const userId = 'test_user_' + Date.now();
        console.log('Using test user:', userId);
        
        // Add a test video
        const video = await db.saveVideo(
            userId,
            '/uploads/statuses/test_video.mp4',
            'Test Video Title',
            'This is a test video',
            10,
            '/uploads/thumbnails/test_thumb.jpg',
            { tags: ['test'], visibility: 'public' }
        );
        
        console.log('Added video:', video);
        
        // Get feed to verify
        const feed = await db.getForYouFeed(userId, { limit: 10 });
        console.log('Feed results:', feed.length, 'videos');
        if (feed.length > 0) {
            console.log('First video in feed:', feed[0]);
        }
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

test();
