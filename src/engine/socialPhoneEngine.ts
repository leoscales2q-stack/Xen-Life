import {
  GameState,
  PhoneDirectoryContact,
  RelationshipPerson,
  SocialComment,
  SocialPost,
} from '../types/game';
import {
  clamp,
  getDateLabel,
  hasPhoneInternetAccess,
  pushLog,
  uid,
} from './simulationEngine';

export const SEEDED_DIRECTORY_CONTACTS: PhoneDirectoryContact[] = [
  {
    id: 'dir_maya',
    name: 'Maya Vance',
    handle: '@mayavance',
    role: 'Tech Founder',
    occupation: 'CEO at Prism Robotics',
    bio: 'Building autonomous logistics & angel backing early founders.',
    isCelebrity: true,
  },
  {
    id: 'dir_marcus',
    name: 'Marcus Sterling',
    handle: '@msterling_vc',
    role: 'Investor',
    occupation: 'Managing Partner at Meridian Capital',
    bio: 'Macro watcher, espresso snob, and early-stage deal maker.',
    isCelebrity: true,
  },
  {
    id: 'dir_aria',
    name: 'Aria Takahashi',
    handle: '@aria_sounds',
    role: 'Musician',
    occupation: 'Indie Synth Producer',
    bio: 'Late-night studio sessions, vinyl crates, and sold-out rooftop sets.',
    isCelebrity: true,
  },
  {
    id: 'dir_devon',
    name: 'Devon Brooks',
    handle: '@devonb',
    role: 'Recruiter',
    occupation: 'Executive Talent Lead',
    bio: 'Always scouting sharp analysts, engineers, and ambitious leaders.',
  },
  {
    id: 'dir_soren',
    name: 'Dr. Soren Lindqvist',
    handle: '@dr_soren',
    role: 'Physician',
    occupation: 'Chief of Longevity Clinic',
    bio: 'Evidence-based sleep, cardio metrics, and preventive medicine.',
  },
  {
    id: 'dir_chloe',
    name: 'Chloe Moreau',
    handle: '@chloebites',
    role: 'Chef',
    occupation: 'Pastry & Bistro Chef',
    bio: 'Hunting down the crispest croissants and hidden neighborhood kitchens.',
  },
  {
    id: 'dir_rex',
    name: 'Rex Mercer',
    handle: '@rex_motors',
    role: 'Collector',
    occupation: 'Track Day Instructor',
    bio: 'Apex lines, twin-scroll turbos, and Sunday morning canyon runs.',
  },
  {
    id: 'dir_nadia',
    name: 'Nadia Okafor',
    handle: '@nadia_law',
    role: 'Attorney',
    occupation: 'Senior Litigation Counsel',
    bio: 'Contract clauses, appellate briefs, and zero tolerance for sloppy exhibits.',
  },
  {
    id: 'dir_leo',
    name: 'Leo Castellan',
    handle: '@leocast',
    role: 'Journalist',
    occupation: 'Meridian City Desk',
    bio: 'Breaking local scoops, city council drama, and market rumors.',
  },
  {
    id: 'dir_kira',
    name: 'Kira Sato',
    handle: '@kirasato',
    role: 'Creator',
    occupation: 'Lifestyle & Travel Host',
    bio: '48 hours in every skyline. Always down for a spontaneous coffee run.',
  },
];

export function getPhoneDirectoryContacts(state: GameState): PhoneDirectoryContact[] {
  const custom = state.phone.directoryContacts ?? [];
  const seen = new Set(custom.map((c) => c.id));
  return [...custom, ...SEEDED_DIRECTORY_CONTACTS.filter((c) => !seen.has(c.id))];
}

function makeHandle(name: string): string {
  return `@${name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'citizen'}`;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildSeededComments(authorName: string, topicTag: string, timeLabel: string): SocialComment[] {
  const pool: { author: string; handle: string; text: string }[] = [
    { author: 'Leo Castellan', handle: '@leocast', text: 'Watching this closely—huge shift for the city this quarter.' },
    { author: 'Kira Sato', handle: '@kirasato', text: 'Wait why is nobody talking about this enough?!' },
    { author: 'Marcus Sterling', handle: '@msterling_vc', text: 'Fundamentals still win over hype every single cycle.' },
    { author: 'Chloe Moreau', handle: '@chloebites', text: 'Honestly needed to read this today. Sending good energy!' },
    { author: 'Devon Brooks', handle: '@devonb', text: '100% agree. People underestimate consistency.' },
    { author: 'Rex Mercer', handle: '@rex_motors', text: 'Wild take on the timeline today lol.' },
    { author: 'Aria Takahashi', handle: '@aria_sounds', text: 'Big vibe shift! Let us collaborate sometime.' },
  ];
  const filtered = pool.filter((p) => p.author !== authorName);
  const count = Math.random() < 0.55 ? 2 : 1;
  const chosen: SocialComment[] = [];
  for (let i = 0; i < count && filtered.length > 0; i++) {
    const idx = Math.floor(Math.random() * filtered.length);
    const item = filtered.splice(idx, 1)[0];
    chosen.push({
      id: uid('cmt'),
      author: item.author,
      handle: item.handle,
      text: topicTag === 'Markets' && Math.random() < 0.35
        ? 'Checking my portfolio every hour right now.'
        : item.text,
      timeLabel,
      isPlayer: false,
    });
  }
  return chosen;
}

export function generateNpcSocialPosts(state: GameState, count = 2): SocialPost[] {
  const timeLabel = getDateLabel(state.economy);
  const existingContents = new Set(state.phone.socialPosts.map((p) => p.content));
  const dir = getPhoneDirectoryContacts(state);
  const livingHumans = state.relationships.filter((r) => r.alive && r.role !== 'Pet');

  const cycleMsg =
    state.economy.cycle === 'Boom'
      ? 'Everyone is hiring and raising rounds right now—this boom cycle feels unstoppable.'
      : state.economy.cycle === 'Recession'
      ? 'Tightening the budget this quarter. Cash flow is king during a downturn.'
      : state.economy.cycle === 'Slowdown'
      ? 'Rates are biting a bit, time to focus on fundamentals over shiny distractions.'
      : 'Steady expansion across local businesses this month. Optimistic for Q4.';

  const generated: SocialPost[] = [];

  for (let i = 0; i < count; i++) {
    const useContact = livingHumans.length > 0 && Math.random() < 0.38;
    let author = '';
    let handle = '';
    let roleLabel = '';
    let content = '';
    let topicTag = 'City';
    let viralTier: SocialPost['viralTier'] = 'Normal';
    let baseLikes = 24 + Math.floor(Math.random() * 140);

    if (useContact) {
      const person = pick(livingHumans);
      author = person.name;
      handle = makeHandle(person.name);
      roleLabel = person.role;
      const contactLines: Record<string, string[]> = {
        Friend: [
          `Just found an incredible hidden spot downtown. Who wants to link up this weekend?`,
          `Late-night coffee & big plans for ${state.economy.year}. Life moves fast!`,
          `Shoutout to ${state.character.firstName} for always keeping it real.`,
        ],
        Partner: [
          `Planning a spontaneous weekend getaway soon. Best chapter yet.`,
          `Cooking dinner tonight and pretending I am on a chef show.`,
        ],
        Spouse: [
          `Home renovation mood boards are taking over my entire camera roll.`,
          `Grateful for our little family chaos this week.`,
        ],
        Sibling: [
          `Trying to stay on top of ${person.occupation} deadlines while remembering to drink water.`,
          `Why did nobody warn us adulthood is 80% paying bills on time?`,
        ],
        Mother: [
          `Garden is blooming nicely this month! Always proud of my family.`,
          `Made homemade soup tonight—wish everyone lived closer!`,
        ],
        Father: [
          `Checking the thermostat twice just to keep the power bill honest.`,
          `Nothing beats an early Saturday morning walk before the city wakes up.`,
        ],
        Coworker: [
          `Another three-hour slide deck review survived. Need triple espresso.`,
          `Office coffee machine is carrying morale on its back today.`,
        ],
        Child: [
          `Just finished studying hard—ready for whatever comes next!`,
          `Can we talk about how fast ${state.economy.year} is flying by?`,
        ],
      };
      const lines = contactLines[person.role] ?? [
        `Making steady progress in ${state.economy.year}. Hope everyone is thriving!`,
      ];
      content = pick(lines);
      topicTag = 'Friends';
      baseLikes = 18 + Math.floor(Math.random() * 75);
    } else {
      const vip = pick(dir);
      author = vip.name;
      handle = vip.handle;
      roleLabel = vip.role;

      const fameMention =
        (state.character.fame ?? 0) >= 35 && Math.random() < 0.25
          ? `Spotted ${state.character.firstName} ${state.character.lastName} making waves around town lately—watch this space.`
          : null;

      const bizMention =
        state.businesses.length > 0 && Math.random() < 0.22
          ? `Heard ${state.businesses[0].name} is gaining serious traction in ${state.businesses[0].industry}.`
          : null;

      const rolePosts: Record<string, { text: string; tag: string; viral?: SocialPost['viralTier'] }[]> = {
        'Tech Founder': [
          { text: 'Shipped a brand-new hardware prototype before midnight. Sleep is optional when velocity hits.', tag: 'Tech', viral: 'Trending' },
          { text: cycleMsg, tag: 'Business' },
        ],
        Investor: [
          { text: `${state.economy.marketNewsHeadline}`, tag: 'Markets', viral: 'Trending' },
          { text: cycleMsg, tag: 'Markets' },
        ],
        Musician: [
          { text: 'Dropped an unreleased synth stem in the studio—should this make the next EP?', tag: 'Music', viral: 'Trending' },
          { text: 'Nothing hits like hearing a crowd sing your chorus back in unison.', tag: 'Music' },
        ],
        Recruiter: [
          { text: 'Hot tip: Strong communication & real project track records beat buzzwords on every resume.', tag: 'Career' },
          { text: 'Hiring managers are paying top dollar this year for specialized licenses and degrees.', tag: 'Career' },
        ],
        Physician: [
          { text: 'Friendly reminder: 30 minutes of zone-2 cardio and 7.5 hours of sleep outperforms any supplement.', tag: 'Health' },
          { text: 'Routine checkups catch 90% of issues early. Do not skip your annual physical!', tag: 'Health' },
        ],
        Chef: [
          { text: 'Just pulled cardamom brioche out of the oven—the whole block smells unreal.', tag: 'Food' },
          { text: 'Secret to restaurant-grade pasta? Save more pasta water than you think you need.', tag: 'Food' },
        ],
        Collector: [
          { text: 'Early morning lap session with zero traffic. Cold air + warm tires = perfection.', tag: 'Auto', viral: 'Trending' },
          { text: 'Keep up on oil changes—nothing ruins a build faster than neglected maintenance.', tag: 'Auto' },
        ],
        Attorney: [
          { text: 'Rule #1 of any contract negotiation: read the exit clause twice before celebrating.', tag: 'Law' },
          { text: 'Nothing sharper than walking into courtroom with airtight forensic discovery.', tag: 'Law' },
        ],
        Journalist: [
          { text: `City Desk Brief: ${state.economy.marketNewsHeadline}`, tag: 'News', viral: 'Trending' },
          { text: `Poll: Are residents feeling optimistic about ${state.economy.year}? Drop your thoughts below.`, tag: 'News' },
        ],
        Creator: [
          { text: 'Just crossed a huge creator milestone—remember to celebrate the small wins too!', tag: 'Lifestyle', viral: 'Viral' },
          { text: 'Rating the best espresso bars in Meridian City—drop your hidden gems!', tag: 'Lifestyle' },
        ],
      };

      const candidate = pick(rolePosts[vip.role] ?? [{ text: cycleMsg, tag: 'City' }]);
      content = fameMention || bizMention || candidate.text;
      topicTag = fameMention ? 'Spotlight' : bizMention ? 'Business' : candidate.tag;
      viralTier = candidate.viral ?? (vip.isCelebrity && Math.random() < 0.35 ? 'Trending' : 'Normal');
      baseLikes = vip.isCelebrity
        ? 450 + Math.floor(Math.random() * 4200)
        : 55 + Math.floor(Math.random() * 320);
    }

    if (existingContents.has(content)) continue;
    existingContents.add(content);

    const seededComments = buildSeededComments(author, topicTag, timeLabel);
    generated.push({
      id: uid('post'),
      author,
      handle,
      roleLabel,
      content,
      likes: baseLikes,
      comments: seededComments.length + Math.floor(baseLikes * 0.04),
      reposts: Math.floor(baseLikes * 0.08),
      commentsList: seededComments,
      timeLabel,
      isPlayer: false,
      viralTier,
      topicTag,
      likedByPlayer: false,
      repostedByPlayer: false,
    });
  }

  return generated;
}

export function refreshChatterFeed(state: GameState): { ok: boolean; state: GameState; error?: string } {
  if (!state.phone.ownedPhone) return { ok: false, state, error: 'No smartphone owned.' };
  const net = hasPhoneInternetAccess(state);
  if (!net.online) return { ok: false, state, error: net.reason };

  const fresh = generateNpcSocialPosts(state, 3);
  const next: GameState = {
    ...state,
    phone: {
      ...state.phone,
      batteryLevel: Math.max(0, state.phone.batteryLevel - 1),
      socialPosts: [...fresh, ...state.phone.socialPosts].slice(0, 45),
    },
  };
  return { ok: true, state: next };
}

export function likeChatterPost(state: GameState, postId: string): GameState {
  return {
    ...state,
    phone: {
      ...state.phone,
      socialPosts: state.phone.socialPosts.map((p) => {
        if (p.id !== postId) return p;
        const already = !!p.likedByPlayer;
        return {
          ...p,
          likedByPlayer: !already,
          likes: Math.max(0, p.likes + (already ? -1 : 1)),
        };
      }),
    },
  };
}

export function repostChatterPost(state: GameState, postId: string): GameState {
  const post = state.phone.socialPosts.find((p) => p.id === postId);
  if (!post) return state;
  const already = !!post.repostedByPlayer;
  return {
    ...state,
    phone: {
      ...state.phone,
      socialFollowers: !already
        ? state.phone.socialFollowers + (Math.random() < 0.45 ? 1 : 0)
        : state.phone.socialFollowers,
      socialPosts: state.phone.socialPosts.map((p) =>
        p.id === postId
          ? {
              ...p,
              repostedByPlayer: !already,
              reposts: Math.max(0, (p.reposts ?? 0) + (already ? -1 : 1)),
            }
          : p
      ),
    },
  };
}

export function toggleFollowHandle(state: GameState, handle: string): GameState {
  const current = state.phone.followedHandles ?? ['@meridianpulse', '@pear_tech'];
  const exists = current.includes(handle);
  const updated = exists ? current.filter((h) => h !== handle) : [...current, handle];
  return {
    ...state,
    phone: {
      ...state.phone,
      followedHandles: updated,
    },
  };
}

export function commentOnChatterPost(
  state: GameState,
  postId: string,
  commentText: string
): { ok: boolean; state: GameState; error?: string } {
  const trimmed = commentText.trim();
  if (!trimmed) return { ok: false, state, error: 'Write a comment first.' };
  const net = hasPhoneInternetAccess(state);
  if (!net.online) return { ok: false, state, error: net.reason };

  const post = state.phone.socialPosts.find((p) => p.id === postId);
  if (!post) return { ok: false, state, error: 'Post not found.' };

  const timeLabel = getDateLabel(state.economy);
  const playerComment: SocialComment = {
    id: uid('cmt'),
    author: `${state.character.firstName} ${state.character.lastName}`,
    handle: state.phone.socialHandle,
    text: trimmed,
    timeLabel,
    isPlayer: true,
  };

  // Generate an authentic reply back from the post author or a follower
  const lower = trimmed.toLowerCase();
  let replyText = `Appreciate you jumping into the thread, ${state.character.firstName}!`;
  if (/agree|facts|true|same|love|great|fire|congrats|nice/.test(lower)) {
    replyText = `Thank you! Always appreciate the support on here.`;
  } else if (/disagree|nah|wrong|cap|overrated|bad/.test(lower)) {
    replyText = `Fair counterpoint—let us see how the numbers shake out next quarter.`;
  } else if (/\?/.test(lower)) {
    replyText = `Great question! Expect a full breakdown on that very soon.`;
  } else if (/collab|meet|coffee|dm|work|hire/.test(lower)) {
    replyText = `Send me a message in Messages—always open to good ideas!`;
  }

  const npcReply: SocialComment = {
    id: uid('cmt'),
    author: post.isPlayer ? 'Maya Vance' : post.author,
    handle: post.isPlayer ? '@mayavance' : post.handle,
    text: replyText,
    timeLabel,
    isPlayer: false,
  };

  const followerBump = post.viralTier === 'Viral' || post.viralTier === 'Trending' ? 3 : 1;

  return {
    ok: true,
    state: {
      ...state,
      character: {
        ...state.character,
        skills: {
          ...state.character.skills,
          communication: clamp(state.character.skills.communication + (Math.random() < 0.4 ? 1 : 0), 0, 100),
        },
      },
      phone: {
        ...state.phone,
        batteryLevel: Math.max(0, state.phone.batteryLevel - 1),
        socialFollowers: state.phone.socialFollowers + followerBump,
        socialPosts: state.phone.socialPosts.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments: p.comments + 2,
                commentsList: [...(p.commentsList ?? []), playerComment, npcReply],
              }
            : p
        ),
      },
    },
  };
}

function buildSmartReply(
  state: GameState,
  targetName: string,
  targetRole: string,
  messageText: string,
  tone: 'friendly' | 'flirt' | 'work' | 'tease'
): { reply: string; affectionDelta: number } {
  const lower = messageText.toLowerCase();

  if (/sorry|apolog|my bad|forgive/.test(lower)) {
    return {
      reply: `Hey ${state.character.firstName}, I really appreciate you saying that. We are totally good!`,
      affectionDelta: 5,
    };
  }
  if (/coffee|dinner|food|lunch|hang|meet|drink|tonight|weekend/.test(lower)) {
    return {
      reply:
        targetRole === 'Partner' || targetRole === 'Spouse' || tone === 'flirt'
          ? `Say less—I have been waiting for you to ask. Pick the time and I am there!`
          : `Count me in! Let us grab a table around 7pm and catch up properly.`,
      affectionDelta: 4,
    };
  }
  if (/job|work|hire|deal|business|project|pitch|meeting|contract|referral/.test(lower)) {
    return {
      reply:
        targetRole === 'Recruiter' || targetRole === 'Investor' || targetRole === 'Tech Founder'
          ? `Respect the initiative, ${state.character.firstName}. Keep sharpening your track record and let us talk numbers soon.`
          : `Sounds ambitious! Let me know how the project goes—rooting for your next milestone.`,
      affectionDelta: 3,
    };
  }
  if (/love|miss|cute|date|gorgeous|handsome/.test(lower) || tone === 'flirt') {
    if (targetRole === 'Parent' || targetRole === 'Mother' || targetRole === 'Father' || targetRole === 'Child') {
      return {
        reply: `Love you tons! Always stay safe and take care of yourself.`,
        affectionDelta: 4,
      };
    }
    if (targetRole === 'Partner' || targetRole === 'Spouse') {
      return {
        reply: `You always know how to make my whole day better. Counting the hours till I see you!`,
        affectionDelta: 5,
      };
    }
    return {
      reply: `Smooth, ${state.character.firstName}—not gonna lie, that caught me smiling.`,
      affectionDelta: 3,
    };
  }
  if (/money|loan|cash|borrow|dollar|\$/.test(lower)) {
    return {
      reply: `Haha tough week? Let us stick to coffee first—or check the Relationships tab if you need a hand.`,
      affectionDelta: 1,
    };
  }
  if (tone === 'tease') {
    return {
      reply: `Oh you are bold today! Wait until I bring that up next time we hang out haha.`,
      affectionDelta: 2,
    };
  }

  const byRole: Record<string, string[]> = {
    Partner: [
      `Miss you! How is your day treating you so far?`,
      `Just wrapped up here—want to unwind together tonight?`,
    ],
    Spouse: [
      `Love hearing from you! Anything we need for home later?`,
      `Same team always. Text me when you head back!`,
    ],
    Mother: [
      `So happy to get your text, ${state.character.firstName}! Make sure you are eating well and sleeping enough.`,
      `You always brighten my day. Let us have a proper catch-up soon!`,
    ],
    Father: [
      `Good to hear from you, kid. Stay steady and keep building smart!`,
      `All quiet over here—proud of the effort you have been putting in.`,
    ],
    Sibling: [
      `Haha wait seriously? Tell me everything next time we link up.`,
      `Trying to survive the week over here—good to hear from you!`,
    ],
    Friend: [
      `Always down to catch up! Been meaning to tell you about this week anyway.`,
      `No way! You stay keeping life interesting haha.`,
    ],
    Recruiter: [
      `Thanks for reaching out, ${state.character.firstName}. Always keep your credentials sharp!`,
    ],
    Investor: [
      `Good note. Watch the macro cycle closely this year—lots of opportunity out there.`,
    ],
    'Tech Founder': [
      `Shipping nonstop over here! Great hearing from you, ${state.character.firstName}.`,
    ],
  };
  const pool = byRole[targetRole] ?? [
    `Hey ${state.character.firstName}! Great hearing from you—hope ${state.economy.year} is treating you well.`,
    `Got your message, ${targetName.split(' ')[0]} checking in! Let us catch up soon.`,
  ];
  return { reply: pick(pool), affectionDelta: 2 };
}

export function sendPhoneChat(
  state: GameState,
  target: { id?: string; name: string; role: string },
  text: string,
  tone: 'friendly' | 'flirt' | 'work' | 'tease' = 'friendly'
): { ok: boolean; state: GameState; error?: string } {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, state, error: 'Type a message first.' };
  if (!state.phone.ownedPhone) return { ok: false, state, error: 'No smartphone owned.' };

  const { reply, affectionDelta } = buildSmartReply(state, target.name, target.role, trimmed, tone);
  const timeLabel = getDateLabel(state.economy);

  const playerMsg = {
    id: uid('msg'),
    senderName: target.name,
    senderRole: target.role,
    text: trimmed,
    timeLabel,
    isFromPlayer: true,
    read: true,
    contactId: target.id,
    tone,
  };
  const replyMsg = {
    id: uid('msg'),
    senderName: target.name,
    senderRole: target.role,
    text: reply,
    timeLabel,
    isFromPlayer: false,
    read: true,
    contactId: target.id,
  };

  const nextRelationships = state.relationships.map((r) =>
    r.id === target.id || r.name === target.name
      ? { ...r, affection: clamp(r.affection + affectionDelta, 0, 100) }
      : r
  );

  return {
    ok: true,
    state: {
      ...state,
      character: {
        ...state.character,
        happiness: clamp(state.character.happiness + 1, 0, 100),
        skills: {
          ...state.character.skills,
          communication: clamp(state.character.skills.communication + (Math.random() < 0.25 ? 1 : 0), 0, 100),
        },
      },
      relationships: nextRelationships,
      phone: {
        ...state.phone,
        batteryLevel: Math.max(0, state.phone.batteryLevel - 1),
        messages: [...state.phone.messages, playerMsg, replyMsg].slice(-80),
      },
    },
  };
}

export function connectDirectoryPerson(
  state: GameState,
  contact: PhoneDirectoryContact
): { ok: boolean; state: GameState; error?: string; message?: string } {
  const already = state.relationships.find((r) => r.name === contact.name);
  if (already) {
    return { ok: false, state, error: `${contact.name} is already in your Relationships circle.` };
  }

  const newFriend: RelationshipPerson = {
    id: uid('rel'),
    name: contact.name,
    role: 'Friend',
    age: clamp(state.character.age + Math.floor(Math.random() * 8 - 3), 18, 65),
    affection: 58,
    wealthTier: contact.isCelebrity ? 'Affluent' : 'Middle Class',
    occupation: contact.occupation,
    alive: true,
  };

  const welcomeMsg = {
    id: uid('msg'),
    senderName: contact.name,
    senderRole: contact.role,
    text: `Hey ${state.character.firstName}! Glad we connected—always good knowing more ambitious folks in town.`,
    timeLabel: getDateLabel(state.economy),
    isFromPlayer: false,
    read: true,
    contactId: newFriend.id,
  };

  return {
    ok: true,
    state: {
      ...state,
      relationships: [newFriend, ...state.relationships],
      character: {
        ...state.character,
        happiness: clamp(state.character.happiness + 3, 0, 100),
      },
      phone: {
        ...state.phone,
        followedHandles: Array.from(new Set([...(state.phone.followedHandles ?? []), contact.handle])),
        messages: [...state.phone.messages, welcomeMsg].slice(-80),
      },
      lifeLog: pushLog(state, 'Social', `Connected with ${contact.name} (${contact.occupation}) via Meridian Messenger.`),
    },
    message: `Added ${contact.name} to your Relationships!`,
  };
}
