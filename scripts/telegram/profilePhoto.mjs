// Operator utility. Never changes the webhook, commands or an existing portrait.
import sharp from 'sharp';

async function installPortrait() {
    const token = process.env.PAVOL_AVATAR_TELEGRAM_BOT_TOKEN?.trim();
    if (!token) throw new Error('Missing configuration');
    async function call(method, body) {
        const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
            method: 'POST', body, redirect: 'error', signal: AbortSignal.timeout(12000),
        });
        if (!response.ok) throw new Error(method + ' HTTP ' + response.status);
        const data = await response.json();
        if (!data.ok) throw new Error(method);
        return data.result;
    }
    const bot = await call('getMe');
    if (!bot.is_bot || bot.username !== 'pavolhejny_bot') throw new Error('Unexpected bot');
    const photos = () => call('getUserProfilePhotos', new URLSearchParams({ user_id: String(bot.id), limit: '1' }));
    if ((await photos()).total_count !== 0) return console.log('Telegram portrait already present');
    const jpg = await sharp('public/people/pavol-hejny-transparent-square.png')
        .resize(640, 640).flatten({ background: '#e5f4f6' }).jpeg({ quality: 92 }).toBuffer();
    const form = new FormData();
    form.set('photo', JSON.stringify({ type: 'static', photo: 'attach://portrait' }));
    form.set('portrait', new Blob([jpg], { type: 'image/jpeg' }), 'pavol.jpg');
    if (await call('setMyProfilePhoto', form) !== true) throw new Error('Upload rejected');
    console.log('Telegram portrait accepted, profile count:', (await photos()).total_count);
}

if (process.env.VERCEL_ENV === 'production' && process.argv.includes('--install-if-empty')) {
    await installPortrait().catch(error => {
        const safe = /^(getMe|getUserProfilePhotos|setMyProfilePhoto) HTTP \d{3}$/.test(error?.message);
        console.warn('Telegram portrait check failed', safe ? error.message : 'check settings');
    });
}
