export const MOCK_USERS = [
  {
    id: 'mock_alice',
    username: 'Alice Chen',
    phone: '09111111111',
    password: 'alice123',
    avatar: null,
    statusText: 'Always up for a good chat! 👋',
    isOnline: true,
    isMock: true,
  },
  {
    id: 'mock_bob',
    username: 'Bob Smith',
    phone: '09222222222',
    password: 'bob123',
    avatar: null,
    statusText: 'Busy but I will reply soon.',
    isOnline: false,
    isMock: true,
  },
  {
    id: 'mock_carol',
    username: 'Carol Davis',
    phone: '09333333333',
    password: 'carol123',
    avatar: null,
    statusText: 'Living life one message at a time 🌟',
    isOnline: true,
    isMock: true,
  },
  {
    id: 'mock_dave',
    username: 'David Lee',
    phone: '09444444444',
    password: 'david123',
    avatar: null,
    statusText: 'Available',
    isOnline: false,
    isMock: true,
  },
]

export const AUTO_REPLIES = [
  'Hey! 👋',
  'That sounds great!',
  'I totally agree with you.',
  'Interesting! Tell me more.',
  'Got it! 👍',
  'Haha, nice one!',
  'Sure, let\'s do it!',
  'I\'ll check that out.',
  'Thanks for sharing!',
  'Awesome! 🎉',
  'Let me think about that...',
  'Yeah, I was thinking the same thing!',
  'No problem at all!',
  'Makes sense to me.',
  'Cool! 😎',
  'On it!',
  'Good point!',
  'That\'s what I\'m talking about! 🔥',
  'Absolutely!',
  'Sounds good to me 👌',
]

export const AVATAR_COLORS = [
  '#6C63FF', '#FF6584', '#43B89C', '#F7B731',
  '#FC5C65', '#20BF6B', '#3867D6', '#8854D0',
  '#fd9644', '#2bcbba',
]

/* ─── Seed conversations shown immediately after login / register ─── */
let _sc = 0
function sm(senderId, receiverId, content, minutesAgo, status = 'read') {
  _sc++
  return {
    id: `seed_${_sc}_${Math.random().toString(36).slice(2, 5)}`,
    senderId, receiverId, content,
    type: 'text', status,
    createdAt: new Date(Date.now() - minutesAgo * 60000).toISOString(),
  }
}

function ck(a, b) { return [a, b].sort().join('|') }

export function createSeedMessages(userId, username) {
  const result = {}

  if (userId.startsWith('mock_')) {
    /* ── Seed for mock users (when demo account logs in first time) ── */
    const others = ['mock_alice', 'mock_bob', 'mock_carol', 'mock_dave'].filter(id => id !== userId)
    const threads = [
      [
        `Hey! How's it going? 👋`,
        `Pretty good! Busy week but managing 😅`,
        `Tell me about it... same here`,
        `At least the weekend is close!`,
        `Can't wait 🙌`,
      ],
      [
        `Yo, what's up?`,
        `Not much, just chilling 😎`,
        `Same lol. We should catch up!`,
        `Definitely! Let's plan something 📅`,
      ],
      [
        `Hey there! Long time no chat 😄`,
        `Right?! How have you been?`,
        `Good! Really good actually 🌟`,
        `Awesome to hear! Same here 😊`,
        `We should chat more often haha`,
        `Agreed! Let's keep in touch 🤝`,
      ],
    ]

    others.forEach((otherId, i) => {
      const thread = threads[i % threads.length]
      const base   = (i + 1) * 500
      result[ck(userId, otherId)] = thread.map((text, j) => {
        const isMine  = j % 2 === 0
        return sm(isMine ? otherId : userId, isMine ? userId : otherId, text, base - j * 3)
      })
    })

    return result
  }

  /* ── Seed for newly registered real users ── */
  // Alice — long warm conversation, yesterday
  result[ck(userId, 'mock_alice')] = [
    sm('mock_alice', userId, `Hey ${username}! 👋 Welcome to ZapChat!`, 1500),
    sm('mock_alice', userId, `I'm Alice. So happy you joined!`, 1498),
    sm(userId, 'mock_alice', `Thanks Alice! Really happy to be here 😊`, 1495),
    sm('mock_alice', userId, `This app is super easy to use right?`, 1492),
    sm(userId, 'mock_alice', `Yes! The UI is so clean 🔥`, 1490),
    sm('mock_alice', userId, `You can also send photos, try it!`, 1488),
    sm(userId, 'mock_alice', `Oh nice, I'll try that now!`, 1485),
    sm('mock_alice', userId, `Let me know if you need anything 🌟`, 1482),
    sm(userId, 'mock_alice', `Will do! Talk soon 🙏`, 1480),
    sm('mock_alice', userId, `Anytime! 😄 See you around!`, 1478),
  ]

  // Bob — casual medium conversation, a few hours ago
  result[ck(userId, 'mock_bob')] = [
    sm('mock_bob', userId, `Hey! Heard you just joined 👀`, 300),
    sm('mock_bob', userId, `Welcome to ZapChat! 🎉`, 298),
    sm(userId, 'mock_bob', `Thanks Bob! Good to meet you`, 295),
    sm('mock_bob', userId, `Same here. Hit me up anytime bro`, 292),
    sm(userId, 'mock_bob', `For sure! Are you usually online?`, 290),
    sm('mock_bob', userId, `Not always haha but I check messages 👍`, 288),
    sm(userId, 'mock_bob', `Cool, I'll ping you sometime!`, 285),
    sm('mock_bob', userId, `Do it! I reply eventually lol 😂`, 283),
  ]

  // Carol — recent conversation, 1 unread message
  result[ck(userId, 'mock_carol')] = [
    sm('mock_carol', userId, `OMG ${username} welcome!! 🎉🎉`, 55),
    sm('mock_carol', userId, `You're going to love it here 💜`, 53),
    sm(userId, 'mock_carol', `Haha thank you Carol!! 😁`, 50),
    sm('mock_carol', userId, `Did you try sending a photo yet?? 📸`, 48),
    sm(userId, 'mock_carol', `Not yet but I definitely will!`, 45),
    sm('mock_carol', userId, `You should! Press the 📎 button 🙌`, 40),
    sm(userId, 'mock_carol', `Oh I see it! Let me try now`, 35),
    sm('mock_carol', userId, `Hey! Let me know how it goes 😊`, 5, 'sent'), // unread
  ]

  // David — short, 2 unread messages at the bottom
  result[ck(userId, 'mock_dave')] = [
    sm('mock_dave', userId, `Hey ${username}, welcome aboard 👋`, 15),
    sm('mock_dave', userId, `Hope you enjoy the app. Let's connect!`, 12, 'sent'), // unread
  ]

  return result
}
