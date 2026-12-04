import { KaraokeSong } from '../types/karaoke'

export const DEMO_SONGS: KaraokeSong[] = [
  {
    id: 'demo-lrc-dem-nhac-pho',
    title: 'Đêm Nhạc Phố (Demo LRC Studio)',
    artist: 'KTV Studio Acoustic Beat',
    sourceType: 'lrc-demo',
    durationText: '00:52',
    demoTempoBpm: 82,
    demoDurationSec: 52,
    lrcText: `[00:01.00]♪ Nhạc dạo mở đầu — Bật Mic & thử Echo/Reverb ngay nhé ♪
[00:05.50]Phố lên đèn vàng, gió khẽ ngang qua hiên nhà
[00:10.20]Một tách trà ấm, ngân nga câu hát chiều tà
[00:15.00]Mặc ngoài kia mưa rơi, lòng ta vẫn thấy thật vui
[00:20.00]Cầm micro lên, hát cho quên hết muộn phiền
[00:25.20]Vang lên câu ca giữa đêm thanh bình
[00:30.00]Echo ngân dài hòa cùng ánh đèn lung linh
[00:35.20]Dù hát một mình nhưng sân khấu này là của riêng ta
[00:40.50]Hát hết đêm nay, lưu lại khoảnh khắc thật hay
[00:46.00]♪ Kết bài — Bấm Dừng Thu để nghe lại bản thu của bạn ♪`
  },
  {
    id: 'demo-lrc-midnight-stage',
    title: 'Midnight Stage (English LRC Demo)',
    artist: 'KTV Studio Synth Ballad',
    sourceType: 'lrc-demo',
    durationText: '00:48',
    demoTempoBpm: 88,
    demoDurationSec: 48,
    lrcText: `[00:01.00]♪ Intro — Warm up your voice and dial in your reverb ♪
[00:05.00]City lights are fading out beyond the window glass
[00:10.00]Turn the spotlight on and let the quiet moments pass
[00:15.00]Every note is glowing in the midnight studio air
[00:20.00]Hold the mic a little closer, sing without a care
[00:25.50]Let the echo carry every melody tonight
[00:31.00]Underneath the crimson stage we make the room feel bright
[00:36.50]One more chorus ringing clear before the final fade
[00:42.00]♪ Outro — Great take! Ready for the next song ♪`
  },
  {
    id: 'yt-karaoke-1',
    title: 'Cắt Đôi Nỗi Sầu — Karaoke Tone Nam',
    artist: 'YouTube Karaoke',
    sourceType: 'youtube',
    youtubeId: '6t-MjBazs3o',
    durationText: '03:15',
    thumbnail: 'https://i.ytimg.com/vi/6t-MjBazs3o/hqdefault.jpg'
  },
  {
    id: 'yt-karaoke-2',
    title: 'Nơi Này Có Anh — Karaoke Beat Chuẩn',
    artist: 'YouTube Karaoke',
    sourceType: 'youtube',
    youtubeId: 'FN7ALfpGxiI',
    durationText: '04:20',
    thumbnail: 'https://i.ytimg.com/vi/FN7ALfpGxiI/hqdefault.jpg'
  },
  {
    id: 'yt-karaoke-3',
    title: 'Ngày Mai Người Ta Lấy Chồng — Karaoke',
    artist: 'YouTube Karaoke',
    sourceType: 'youtube',
    youtubeId: 'vTJdVE_gjI0',
    durationText: '06:02',
    thumbnail: 'https://i.ytimg.com/vi/vTJdVE_gjI0/hqdefault.jpg'
  }
]
