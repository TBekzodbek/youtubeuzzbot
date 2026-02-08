require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const ytdl = require('@distube/ytdl-core');
const fs = require('fs');

// Replace with your Telegram Bot Token
const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
    console.error('TELEGRAM_BOT_TOKEN is not defined in .env file');
    process.exit(1);
}

const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.send('Bot is running!');
});

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});

// Create a bot that uses 'polling' to fetch new updates
const bot = new TelegramBot(token, { polling: true });

console.log('Bot is running...');

// Matches "/start"
bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId, 'Welcome! Send me a YouTube URL and I will download the video for you.');
});

// Listen for any kind of message. There are different kinds of
// messages.
bot.on('message', async (msg) => {
    const chatId = msg.chat.id;
    const text = msg.text;

    if (!text || text.startsWith('/')) return;

    if (ytdl.validateURL(text)) {
        bot.sendMessage(chatId, 'Valid YouTube URL found. Processing...');

        try {
            const info = await ytdl.getInfo(text);
            const title = info.videoDetails.title;
            const filename = `${title.replace(/[^a-zA-Z0-9]/g, '_')}.mp4`;

            // Limit video length/size if necessary for Telegram bot API 
            // (Standard bots can send files up to 50MB)
            // For larger files, you might need a local server logic or stream directly if supported.
            // Here we stream directly to Telegram.

            bot.sendMessage(chatId, `Downloading and sending: ${title}`);

            const stream = ytdl(text, { filter: 'audioandvideo' }); // ensure both audio and video are present

            // Send video directly from stream
            bot.sendVideo(chatId, stream, { caption: title }, { filename: filename })
                .then(() => {
                    console.log(`Sent video: ${title}`);
                })
                .catch((error) => {
                    console.error('Error sending video:', error);
                    bot.sendMessage(chatId, 'Error sending video. It might be too large for the Telegram Bot API (Limit 50MB).');
                });

        } catch (error) {
            console.error('Error fetching video info:', error);
            bot.sendMessage(chatId, 'Error processing YouTube URL.');
        }

    } else {
        bot.sendMessage(chatId, 'Please send a valid YouTube URL.');
    }
});
