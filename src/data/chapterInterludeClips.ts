import cafe from '../assets/chapter-interlude/cafe.webp';
import { NEW_LIFE_INTERLUDE_COPY } from './newLifeStoryCopy.ts';
import cafeMotion from '../assets/chapter-interlude/cafe-motion.webp';
import demonstrate from '../assets/chapter-interlude/demonstrate.webp';
import demonstrateMotion from '../assets/chapter-interlude/demonstrate-motion.webp';
import doors from '../assets/chapter-interlude/doors.webp';
import emptyCafe from '../assets/chapter-interlude/emptyCafe.webp';
import emptyCafeMotion from '../assets/chapter-interlude/emptyCafe-motion.webp';
import hospital from '../assets/chapter-interlude/hospital.webp';
import hospitalMotion from '../assets/chapter-interlude/hospital-motion.webp';
import housing from '../assets/chapter-interlude/housing.webp';
import housingMotion from '../assets/chapter-interlude/housing-motion.webp';
import invitation from '../assets/chapter-interlude/invitation.webp';
import invitationMotion from '../assets/chapter-interlude/invitation-motion.webp';
import leaseVisit from '../assets/chapter-interlude/leaseVisit.webp';
import ledger from '../assets/chapter-interlude/ledger.webp';
import ledgerMotion from '../assets/chapter-interlude/ledger-motion.webp';
import listing from '../assets/chapter-interlude/listing.webp';
import listingMotion from '../assets/chapter-interlude/listing-motion.webp';
import message from '../assets/chapter-interlude/message.webp';
import messageMotion from '../assets/chapter-interlude/message-motion.webp';
import missed from '../assets/chapter-interlude/missed.webp';
import coworker from '../assets/chapter-interlude/office.webp';
import coworkerMotion from '../assets/chapter-interlude/office-motion.webp';
import photoGroup from '../assets/chapter-interlude/photoGroup.webp';
import platform from '../assets/chapter-interlude/platform.webp';
import platformMotion from '../assets/chapter-interlude/platform-motion.webp';
import retire from '../assets/chapter-interlude/retire.webp';
import retireMotion from '../assets/chapter-interlude/retire-motion.webp';
import separate from '../assets/chapter-interlude/separate.webp';
import separateMotion from '../assets/chapter-interlude/separate-motion.webp';
import share from '../assets/chapter-interlude/share.webp';
import shareMotion from '../assets/chapter-interlude/share-motion.webp';
import walk from '../assets/chapter-interlude/walk.webp';
import walkMotion from '../assets/chapter-interlude/walk-motion.webp';
import weekend from '../assets/chapter-interlude/weekend.webp';
import weekendMotion from '../assets/chapter-interlude/weekend-motion.webp';
import windowSeat from '../assets/chapter-interlude/windowSeat.webp';
import alley from '../assets/redesign/scenes/dayAlley.webp';
import proofRoomMay from '../assets/chapter-interlude/proofRoomMay.webp';
import desk from '../assets/redesign/scenes/deskSneak.png';
import office from '../assets/redesign/scenes/dayOffice.png';
import rain from '../assets/redesign/scenes/nightRain.png';
import homeward from '../assets/redesign/scenes/nightClear.png';
import running from '../assets/chapter-interlude/running.webp';
import reunionWedding from '../assets/chapter-interlude/reunionWedding.webp';
import { blindDateFactId, type BlindDateStep } from '../engine/blindDateWindows.ts';
import { CAREER_HANDOVER_ACCEPTED, CAREER_STORY_ID } from '../engine/careerStory.ts';
import { CAREER_INTERLUDE } from './careerStory.ts';
import { FAMILY_SHARE, FAMILY_VISIT, NEIGHBOR_CONTACT } from './lifeStoryBundle.ts';
import {
  REUNION_DATING, REUNION_DISTANCE_FRIEND, REUNION_FOLLOW_UP_DATING, REUNION_FOLLOW_UP_ENDED, REUNION_FOLLOW_UP_FRIEND,
  REUNION_FRIEND, REUNION_STORY, ROMANCE_FOLLOW_UP_INTERLUDE_COPY as followUpCopy,
  RUNNING_DATING, RUNNING_ENDED, RUNNING_FOLLOW_UP_DATING, RUNNING_FOLLOW_UP_ENDED, RUNNING_FOLLOW_UP_FRIEND,
  RUNNING_FRIEND, RUNNING_STORY,
} from './romanceStoryCopy.ts';

const image = (still: string, alt: string, motion?: string) => ({
  still, alt, ...(motion ? { motion } : {}),
});

export const INTERLUDE_ART = {
  alley: image(alley, '눈앞에 이어지는 동네 골목'),
  cafe: image(cafe, '찻잔 너머 맞은편에 앉은 상대', cafeMotion),
  coworker: image(coworker, '사무실의 맞은편 책상과 모니터', coworkerMotion),
  demonstrate: image(demonstrate, '같은 화면을 보며 검산하는 담당자', demonstrateMotion),
  proofRoomMay: image(proofRoomMay, '새잎이 보이는 창가 책상 위의 휴대폰'),
  desk: image(desk, '책상 앞에서 보는 사무실'),
  doors: image(doors, '각자의 집 현관 두 곳'),
  emptyCafe: image(emptyCafe, '빈 카페 테이블과 창밖 빗길', emptyCafeMotion),
  homeward: image(homeward, '가로등이 켜진 저녁 귀갓길 골목'),
  hospital: image(hospital, '앉은 자리에서 보이는 병원 대기실', hospitalMotion),
  housing: image(housing, '집 이야기를 나누는 맞은편 상대', housingMotion),
  invitation: image(invitation, '손에 든 휴대폰의 약속 알림', invitationMotion),
  leaseVisit: image(leaseVisit, '둘러본 빈집의 창과 창밖 동네'),
  ledger: image(ledger, '책상 위 열린 장부', ledgerMotion),
  listing: image(listing, '옆의 상대와 함께 보는 매물 화면', listingMotion),
  message: image(message, '손에 든 휴대폰의 메시지', messageMotion),
  missed: image(missed, '비어 있는 내 책상 너머에서 일하는 팀'),
  office: image(office, '내 자리에서 보는 사무실'),
  photoGroup: image(photoGroup, '골목 가게를 사진에 담는 사진 모임 사람들'),
  platform: image(platform, '눈앞의 승강장과 열차', platformMotion),
  rain: image(rain, '비 오는 퇴근길'),
  reunionWedding: image(reunionWedding, '결혼식장 원탁 건너편에서 웃는 해원'),
  retire: image(retire, '이불 속에서 바라보는 아침 창가', retireMotion),
  running: image(running, '아침 강변 산책로 벤치에 놓인 물병 두 개와 수건, 앞서 걸어가는 지안의 뒷모습'),
  separate: image(separate, '골목 끝으로 멀어지는 상대', separateMotion),
  share: image(share, '담당자 옆에서 함께 열어 본 팀 폴더', shareMotion),
  walk: image(walk, '저녁 골목을 함께 걷는 상대', walkMotion),
  weekend: image(weekend, '낮에 함께 걷는 상대와 골목', weekendMotion),
  windowSeat: image(windowSeat, '물건을 정돈한 집의 창가'),
};

type Art = keyof typeof INTERLUDE_ART;
export type InterludeAge = 29 | 35 | 45 | 55;
type Area = 'work' | 'home' | 'relationship' | 'care' | 'neighborhood' | 'hobby';

interface FactMatch {
  storyId: string;
  ids: readonly string[];
  age?: InterludeAge;
}

export interface InterludeClip {
  id: string;
  age: InterludeAge;
  area: Area;
  story: string;
  priority: number;
  outcome: FactMatch;
  requires?: readonly FactMatch[];
  excludes?: readonly FactMatch[];
  slot?: 1 | 2;
  supersedes?: readonly string[];
  text: string;
  art: Art;
}

const dateStory = 'blind-date';
function dateFact(step: BlindDateStep, result: string, age?: InterludeAge): FactMatch {
  return { storyId: dateStory, ids: [blindDateFactId(step, result)], age };
}
const firstMeeting = dateFact('weekend', 'yes', 29);
const secondBooking: FactMatch = { storyId: dateStory, ids: [blindDateFactId('contact', 'yes'), blindDateFactId('contact', 'walk')], age: 29 };
const secondMeeting: FactMatch = { storyId: dateStory, ids: [blindDateFactId('tea', 'yes'), blindDateFactId('tea', 'walk')], age: 29 };
const secondTea = dateFact('tea', 'yes', 29);
const secondWalk = dateFact('tea', 'walk', 29);
const reunionBooking: FactMatch = { storyId: dateStory, ids: [blindDateFactId('reconnect', 'yes'), blindDateFactId('reconnect', 'walk')], age: 35 };
const reunion: FactMatch = { storyId: dateStory, ids: [blindDateFactId('reunion', 'yes'), blindDateFactId('reunion', 'walk')], age: 35 };
const dating = dateFact('relationship', 'dating', 35);
const april = dateFact('april', 'yes', 45);
const housePlan = dateFact('housing', 'view', 45);
const familyCare: FactMatch = { storyId: 'family-care', ids: [FAMILY_VISIT, FAMILY_SHARE], age: 45 };
const earlierCoworker: FactMatch = { storyId: CAREER_STORY_ID, ids: ['career-coworker-checked', 'career-coworker-separate'], age: 35 };
const acceptedHandover: FactMatch = { storyId: CAREER_STORY_ID, ids: [CAREER_HANDOVER_ACCEPTED], age: 55 };

function relation(id: string, age: InterludeAge, step: BlindDateStep, result: string, priority: number, art: Art,
  text: string, requires: readonly FactMatch[] = [], area: Area = 'relationship', supersedes?: readonly string[]): InterludeClip {
  return { id, age, area, story: dateStory, priority, outcome: dateFact(step, result), requires, art, text, supersedes };
}

function work(id: string, age: InterludeAge, priority: number, art: Art,
  text: string, requires?: readonly FactMatch[], slot?: InterludeClip['slot']): InterludeClip {
  return { id, age, area: 'work', story: CAREER_STORY_ID, priority,
    outcome: { storyId: CAREER_STORY_ID, ids: [id] }, requires, art, text, slot };
}

function everyday(id: string, age: InterludeAge, area: Area, story: string, priority: number, art: Art, text: string,
  requires?: readonly FactMatch[]): InterludeClip {
  return { id, age, area, story, priority, outcome: { storyId: story, ids: [id] }, requires, art, text };
}

export const INTERLUDE_CLIPS: readonly InterludeClip[] = [
  everyday('running-first-run:yes', 29, 'relationship', RUNNING_STORY, 30, 'running', '동네 달리기 모임에서 지안을 처음 만났다.'),
  everyday('running-second-run:yes', 29, 'relationship', RUNNING_STORY, 31, 'running', '지안과 다시 달렸다. 이번에는 서로의 속도를 알았다.'),
  everyday('running-walk:yes', 29, 'relationship', RUNNING_STORY, 32, 'alley', '지안과 시간을 맞춰 동네 길을 천천히 걸었다.'),
  everyday(RUNNING_FRIEND, 29, 'relationship', RUNNING_STORY, 33, 'message', '함께 달리던 지안과 친구로 지내기로 했다.'),
  everyday(RUNNING_DATING, 29, 'relationship', RUNNING_STORY, 38, 'message', '지안과 서로의 마음을 확인하고 교제를 시작했다.'),
  everyday(RUNNING_FOLLOW_UP_FRIEND, 29, 'relationship', RUNNING_STORY, 33, 'message', followUpCopy[RUNNING_FOLLOW_UP_FRIEND]),
  everyday(RUNNING_FOLLOW_UP_DATING, 29, 'relationship', RUNNING_STORY, 38, 'message', followUpCopy[RUNNING_FOLLOW_UP_DATING]),
  everyday(RUNNING_FOLLOW_UP_ENDED, 29, 'relationship', RUNNING_STORY, 33, 'message', followUpCopy[RUNNING_FOLLOW_UP_ENDED]),
  everyday('running-reconnect:reply', 35, 'relationship', RUNNING_STORY, 25, 'message', '오랜만에 온 지안의 연락에 답장을 보냈다.'),
  everyday(RUNNING_ENDED, 35, 'relationship', RUNNING_STORY, 36, 'message', '지안과 이야기를 나누고 교제를 마무리했다.'),
  everyday('reunion-wedding:yes', 35, 'relationship', REUNION_STORY, 30, 'reunionWedding', '동기의 결혼식에서 오랜 친구 해원을 다시 만났다.'),
  everyday('reunion-walk:yes', 35, 'relationship', REUNION_STORY, 31, 'alley', '결혼식에서 다시 만난 해원과 동네를 걸었다.'),
  everyday(REUNION_DISTANCE_FRIEND, 35, 'relationship', REUNION_STORY, 32, 'message', '해원과 가끔 안부를 나누기로 했다.'),
  everyday(REUNION_FRIEND, 35, 'relationship', REUNION_STORY, 33, 'message', '오래 알고 지낸 해원과 친구로 지내기로 했다.'),
  everyday(REUNION_DATING, 35, 'relationship', REUNION_STORY, 38, 'message', '오랜 친구 해원과 서로의 마음을 확인하고 교제를 시작했다.'),
  everyday(REUNION_FOLLOW_UP_FRIEND, 35, 'relationship', REUNION_STORY, 33, 'message', followUpCopy[REUNION_FOLLOW_UP_FRIEND]),
  everyday(REUNION_FOLLOW_UP_DATING, 35, 'relationship', REUNION_STORY, 38, 'message', followUpCopy[REUNION_FOLLOW_UP_DATING]),
  everyday(REUNION_FOLLOW_UP_ENDED, 35, 'relationship', REUNION_STORY, 33, 'message', followUpCopy[REUNION_FOLLOW_UP_ENDED]),
  everyday('running-midlife:send', 45, 'relationship', RUNNING_STORY, 28, 'message', '예전 공원의 벤치가 바뀐 일을 지안에게 전했다.'),
  everyday('reunion-midlife:send', 45, 'relationship', REUNION_STORY, 28, 'message', '해원에게 예전 동기들이 모인다는 소식을 전했다.'),
  everyday('running-retirement:send', 55, 'relationship', RUNNING_STORY, 28, 'message', '지안에게 마지막 월급을 받았다고 전했다.'),
  everyday('reunion-retirement:send', 55, 'relationship', REUNION_STORY, 28, 'message', '해원에게 마지막 월급을 받았다고 전했다.'),
  everyday('photo-outing:solo', 29, 'hobby', 'photo-walk', 27, 'alley', NEW_LIFE_INTERLUDE_COPY['photo-outing:solo']!),
  everyday('photo-outing:group', 29, 'hobby', 'photo-walk', 27, 'photoGroup', NEW_LIFE_INTERLUDE_COPY['photo-outing:group']!),
  everyday('photo-outing:missed', 29, 'hobby', 'photo-walk', 23, 'invitation', NEW_LIFE_INTERLUDE_COPY['photo-outing:missed']!),
  everyday('photo-return:shoot', 35, 'hobby', 'photo-walk', 27, 'alley', NEW_LIFE_INTERLUDE_COPY['photo-return:shoot']!),
  everyday('photo-closing:shoot', 45, 'hobby', 'photo-walk', 27, 'alley', NEW_LIFE_INTERLUDE_COPY['photo-closing:shoot']!),
  everyday('photo-last-commute:shoot', 55, 'hobby', 'photo-walk', 27, 'alley', NEW_LIFE_INTERLUDE_COPY['photo-last-commute:shoot']!),
  everyday('lease-visit:visit', 35, 'home', 'home-lease', 24, 'leaseVisit', NEW_LIFE_INTERLUDE_COPY['lease-visit:visit']!),
  everyday('lease-visit:missed', 35, 'home', 'home-lease', 22, 'invitation', NEW_LIFE_INTERLUDE_COPY['lease-visit:missed']!),
  everyday('lease-contract:move', 35, 'home', 'home-lease', 35, 'doors', NEW_LIFE_INTERLUDE_COPY['lease-contract:move']!),
  everyday('lease-contract:stay', 35, 'home', 'home-lease', 27, 'ledger', NEW_LIFE_INTERLUDE_COPY['lease-contract:stay']!),
  everyday('lease-midlife:arrange', 45, 'home', 'home-lease', 24, 'windowSeat', NEW_LIFE_INTERLUDE_COPY['lease-midlife:arrange']!),
  everyday('lease-retirement:tidy', 55, 'home', 'home-lease', 24, 'retire', NEW_LIFE_INTERLUDE_COPY['lease-retirement:tidy']!),
  everyday('dinner-reconnect:reply', 35, 'relationship', 'coworker-dinner', 24, 'message', NEW_LIFE_INTERLUDE_COPY['dinner-reconnect:reply']!),
  everyday('dinner-midlife:send', 45, 'relationship', 'coworker-dinner', 24, 'message', NEW_LIFE_INTERLUDE_COPY['dinner-midlife:send']!),
  everyday('dinner-retirement:message', 55, 'relationship', 'coworker-dinner', 24, 'message', NEW_LIFE_INTERLUDE_COPY['dinner-retirement:message']!),
  relation('first-offer-declined', 29, 'offer', 'no', 10, 'office', '동기가 소개팅을 제안했다. 이번에는 사양했다.'),
  relation('first-meeting-declined', 29, 'weekend', 'no', 18, 'invitation',
    '동기의 소개로 주말에 만나기로 했지만, 그 약속에는 나가지 않았다.', [dateFact('offer', 'yes', 29)]),
  relation('first-meeting-missed', 29, 'weekend', 'missed', 18, 'emptyCafe',
    '동기의 소개로 주말에 만나기로 했지만 약속한 날 만나지 못했다.', [dateFact('offer', 'yes', 29)]),
  relation('first-meeting', 29, 'weekend', 'yes', 22, 'cafe', '스물아홉에 소개팅으로 한 사람을 만났다.'),
  relation('first-contact-missed', 29, 'contact', 'missed', 23, 'message',
    '첫 만남 뒤 연락이 왔지만 확인하지 못했다.', [firstMeeting]),
  relation('first-goodbye', 29, 'contact', 'no', 28, 'message',
    '소개팅으로 한 사람을 만났다. 첫 만남 뒤 인사를 건네고 연락을 마쳤다.', [firstMeeting]),
  relation('second-meeting-missed', 29, 'tea', 'missed', 27, 'emptyCafe',
    '첫 만남 뒤 다시 보기로 했지만 약속한 날 만나지 못했다.', [firstMeeting, secondBooking]),
  relation('second-meeting-declined', 29, 'tea', 'no', 27, 'invitation',
    '첫 만남 뒤 다시 보기로 했지만, 두 번째 약속에는 나가지 않았다.', [firstMeeting, secondBooking]),
  relation('second-meeting-tea', 29, 'tea', 'yes', 27, 'cafe',
    '소개로 만난 사람과 다시 마주 앉아 차를 마셨다.', [firstMeeting]),
  relation('second-meeting-walk', 29, 'tea', 'walk', 27, 'walk',
    '소개로 만난 사람과 두 번째 만남에서는 동네를 함께 걸었다.', [firstMeeting]),
  relation('second-goodbye', 29, 'continue', 'no', 32, 'message',
    '소개로 만난 사람과 한 번 더 시간을 보냈다. 두 번째 만남 뒤 연락을 마쳤다.', [firstMeeting, secondTea]),
  relation('second-occasional', 29, 'continue', 'occasional', 32, 'message',
    '소개로 만난 사람과 한 번 더 시간을 보냈다. 가끔 서로의 안부를 묻기로 했다.', [firstMeeting, secondTea]),
  relation('second-walk-goodbye', 29, 'continue', 'no', 32, 'walk',
    '차 대신 함께 동네를 걸었다. 그 만남을 끝으로 연락을 마쳤다.', [firstMeeting, secondWalk]),
  relation('second-walk-occasional', 29, 'continue', 'occasional', 32, 'walk',
    '차 대신 함께 동네를 걸었다. 그 뒤로 가끔 안부를 묻기로 했다.', [firstMeeting, secondWalk]),
  relation('weekend-walk-missed', 29, 'weekend-walk', 'missed', 32, 'invitation',
    '산책을 약속한 다음 주말이 왔다. 그날 함께 걷지 못했다.', [firstMeeting, dateFact('continue', 'weekend', 29)]),
  relation('weekend-walk-declined', 29, 'weekend-walk', 'no', 32, 'invitation',
    '다음 주말에 함께 걷기로 했지만, 그 약속에는 나가지 않았다.', [firstMeeting, dateFact('continue', 'weekend', 29)]),
  relation('weekend-walk', 29, 'weekend-walk', 'walk', 32, 'weekend',
    '소개로 만난 사람과 다음 주말에도 함께 동네를 걸었다.', [firstMeeting, secondMeeting]),
  relation('walk-occasional', 29, 'connection', 'occasional', 36, 'message',
    '주말에 함께 걷고 나서 가끔 서로의 안부를 묻기로 했다.', [firstMeeting, dateFact('weekend-walk', 'walk', 29)]),
  relation('walk-goodbye', 29, 'connection', 'end', 36, 'separate',
    '주말에 함께 걷고 나서 앞으로 어떻게 지낼지 이야기했다. 그만 만나기로 했다.', [firstMeeting, dateFact('weekend-walk', 'walk', 29)]),
  everyday('household-first-pay:plan', 29, 'home', 'household', 21, 'ledger', '첫 월급을 받고 다음 달 월세를 장부에 적었다.'),
  everyday('household-first-pay:keep', 29, 'home', 'household', 12, 'ledger', '첫 월급과 다음 월세를 확인하고 지금대로 지내기로 했다.'),
  everyday('coworker-dinner-message:reply', 29, 'relationship', 'coworker-dinner', 20, 'message', '함께 저녁을 먹었던 동기에게 안부를 전했다.'),
  everyday('coworker-dinner-message:pass', 29, 'relationship', 'coworker-dinner', 11, 'message', '함께 저녁을 먹었던 동기가 보낸 사진을 봤다.'),
  work('career-month-end-documented', 29, 23, 'coworker', '회사에서 월말 검산 순서를 정리해 팀에 공유했다.'),
  work('career-month-end-finished', 29, 9, 'desk', '회사에서 맡은 월말 업무를 마쳤다.'),

  relation('reconnect-reply', 35, 'reconnect', 'no', 23, 'message',
    '소개로 만났던 사람에게 오랜만에 안부를 전했다.', [firstMeeting]),
  relation('reconnect-missed', 35, 'reconnect', 'missed', 12, 'message',
    '소개로 만났던 사람의 연락이 왔지만 그때는 확인하지 못했다.', [firstMeeting]),
  relation('reunion-missed', 35, 'reunion', 'missed', 24, 'invitation',
    '오랜만에 다시 만나기로 했지만 약속한 날 만나지 못했다.', [firstMeeting, reunionBooking]),
  relation('reunion-declined', 35, 'reunion', 'no', 24, 'invitation',
    '오랜만에 다시 만나기로 했지만, 잡아 둔 약속에는 나가지 않았다.', [firstMeeting, reunionBooking]),
  relation('reunion-tea', 35, 'reunion', 'yes', 29, 'cafe',
    '스물아홉에 소개로 만난 사람과 서른다섯에 다시 마주 앉아 차를 마셨다.', [firstMeeting]),
  relation('reunion-walk', 35, 'reunion', 'walk', 29, 'walk',
    '스물아홉에 소개로 만난 사람과 서른다섯에 다시 만나 동네를 걸었다.', [firstMeeting]),
  relation('reunion-follow-up-occasional', 35, 'reunion-follow-up', 'occasional', 33, 'message',
    '오랜만에 다시 만난 사람과 가끔 서로의 안부를 묻기로 했다.', [firstMeeting, reunion]),
  relation('reunion-follow-up-ended', 35, 'reunion-follow-up', 'end', 38, 'separate',
    '오랜만에 다시 만났다. 이야기를 나눈 끝에 그만 만나기로 했다.', [firstMeeting, reunion]),
  relation('reunion-weekend-missed', 35, 'reunion-weekend', 'missed', 33, 'invitation',
    '다시 만난 뒤 주말에 산책을 약속했지만 그날 함께 걷지 못했다.',
    [firstMeeting, reunion, dateFact('reunion-follow-up', 'weekend', 35)]),
  relation('reunion-weekend-declined', 35, 'reunion-weekend', 'no', 33, 'invitation',
    '다시 만난 뒤 주말에도 함께 걷기로 했지만, 그 약속에는 나가지 않았다.',
    [firstMeeting, reunion, dateFact('reunion-follow-up', 'weekend', 35)]),
  relation('reunion-weekend', 35, 'reunion-weekend', 'walk', 33, 'weekend',
    '오랜만에 다시 만났다. 그 뒤 주말에도 함께 걸었다.', [firstMeeting, reunion]),
  relation('reunion-dating', 35, 'relationship', 'dating', 37, 'weekend',
    '소개로 만났던 사람과 다시 만났다. 주말에 함께 걷고 우리는 연인이 됐다.',
    [firstMeeting, reunion, dateFact('reunion-weekend', 'walk', 35)]),
  relation('reunion-occasional', 35, 'relationship', 'occasional', 37, 'message',
    '주말에 함께 걸은 뒤 가끔 서로의 안부를 묻기로 했다.', [firstMeeting, reunion, dateFact('reunion-weekend', 'walk', 35)]),
  relation('reunion-ended', 35, 'relationship', 'end', 38, 'separate',
    '오랜만에 다시 만났다. 주말에 함께 걸은 뒤 그만 만나기로 했다.', [firstMeeting, reunion, dateFact('reunion-weekend', 'walk', 35)]),
  work('career-coworker-checked', 35, 24, 'demonstrate', '회사에서는 후배와 월말 표를 한 줄씩 검산했다.'),
  work('career-coworker-separate', 35, 19, 'coworker', '후배와 각자 맡은 월말 업무를 마쳤다.'),
  everyday('household-renewal:inspect', 35, 'home', 'household', 23, 'ledger', '갱신 봉투를 열어 보고 집에서 고칠 곳을 살펴봤다.'),
  everyday('household-renewal:keep', 35, 'home', 'household', 13, 'ledger', '갱신 봉투를 읽고 집을 지금대로 쓰기로 했다.'),

  relation('april-missed', 45, 'april', 'missed', 14, 'invitation',
    '앞으로 어떻게 지낼지 따로 이야기하지 못했다. 그전부터 이어 온 교제는 계속됐다.', [firstMeeting, dating]),
  relation('april-continue', 45, 'april', 'yes', 27, 'housing', '집 계약을 갱신할 때가 됐다. 우리는 앞으로도 계속 만나기로 했다.', [firstMeeting, dating]),
  relation('april-occasional', 45, 'april', 'occasional', 32, 'message',
    '앞으로는 가끔 서로의 안부를 묻기로 했다.', [firstMeeting]),
  relation('april-end', 45, 'april', 'end', 33, 'separate', '앞으로 어떻게 지낼지 이야기를 나누고 서로의 관계를 마쳤다.', [firstMeeting]),
  relation('april-stay-apart', 45, 'housing', 'apart', 34, 'doors',
    '계속 만나면서 각자의 집을 유지하기로 했다. 지금도 만나고 있다.', [firstMeeting, dating, april], 'home', ['april-continue']),
  {
    id: 'solo-lease', age: 45, area: 'home', story: 'personal-lease', priority: 19, outcome: dateFact('housing', 'apart'),
    requires: [firstMeeting], excludes: [april], text: '지금 살고 있는 집의 계약을 갱신했다.', art: 'ledger',
  },
  relation('april-plan', 45, 'housing', 'view', 26, 'housing', '계속 만나면서 함께 살 집을 알아보기로 했다.', [firstMeeting, dating, april], 'home', ['april-continue']),
  relation('april-quote', 45, 'housing-follow-up', 'quote', 36, 'listing',
    '함께 살 집의 보증금과 월세 견적을 확인했다.', [firstMeeting, dating, april, housePlan], 'home', ['april-continue', 'april-plan']),
  relation('april-deferred', 45, 'housing-follow-up', 'defer', 36, 'housing',
    '함께 살 집을 알아보기로 했다가, 집에 대한 결정은 일단 미뤘다.', [firstMeeting, dating, april, housePlan], 'home', ['april-continue', 'april-plan']),
  relation('april-undecided', 45, 'housing-follow-up', 'missed', 35, 'housing',
    '함께 살 집을 알아보기로 했지만, 집에 대한 결정을 내리지 못했다.', [firstMeeting, dating, april, housePlan], 'home', ['april-continue', 'april-plan']),
  everyday(FAMILY_VISIT, 45, 'care', 'family-care', 32, 'hospital', '마흔다섯에 가족과 병원에 다녀왔다.'),
  everyday(FAMILY_SHARE, 45, 'care', 'family-care', 32, 'message', '가족과 통화해 병원에 함께 갈 사람을 정했다.'),
  work('career-revise-together', 45, 25, 'demonstrate', '회사에서는 후배와 월말 검산 순서를 고쳤다.', [earlierCoworker]),
  work('career-revise-alone', 45, 25, 'desk', '팀 작업표의 월말 검산 순서를 고쳤다.'),
  work('career-revise-kept', 45, 13, 'desk', '작업 순서는 그대로 두고 맡은 일을 마쳤다.'),
  everyday('household-book-and-account:record', 45, 'home', 'household', 22, 'ledger', '생활비와 주식 손익을 장부에 따로 적었다.'),

  relation('retirement-walk', 55, 'retirement-walk', 'walk', 28, 'weekend',
    '은퇴를 앞두고 오랫동안 만난 사람과 평일 오전에 동네를 걸었다.', [dating, dateFact('retirement', 'walk', 55)]),
  relation('retirement-message', 55, 'retirement', 'message', 25, 'message', '은퇴 소식을 전한 뒤 짧게 안부를 주고받았다.', [firstMeeting]),
  relation('retirement-walk-declined', 55, 'retirement-walk', 'no', 23, 'invitation',
    '함께 걷기로 했지만 그날 약속에는 나가지 않았다.', [dating, dateFact('retirement', 'walk', 55)]),
  relation('retirement-walk-missed', 55, 'retirement-walk', 'missed', 23, 'invitation',
    '은퇴를 앞두고 산책을 약속했지만 그날 함께 걷지 못했다.', [dating, dateFact('retirement', 'walk', 55)]),
  relation('retirement-reflection', 55, 'retirement-reflection', 'yes', 27, 'alley',
    '은퇴를 앞두고 예전에 관계를 마쳤던 때를 잠시 돌아봤다.', [firstMeeting, dateFact('april', 'end', 45)]),
  everyday('family-check-in:reply', 55, 'care', 'family-care', 25, 'message', '다시 온 연락에 가족과 안부를 나눴다.', [familyCare]),
  everyday('family-check-in:read', 55, 'care', 'family-care', 13, 'message', '가족이 보낸 안부를 읽어 뒀다.', [familyCare]),
  everyday(NEIGHBOR_CONTACT, 55, 'neighborhood', 'neighbor', 24, 'message', '복도에서 만난 이웃과 연락처를 주고받았다.'),
  everyday('neighbor-introduction:greet', 55, 'neighborhood', 'neighbor', 13, 'message', '복도에서 이웃과 인사만 나눴다.'),
  everyday('household-last-pay:plan', 55, 'home', 'household', 26, 'ledger', '마지막 월급을 확인하고 은퇴 뒤의 지출 계획을 적었다.'),
  work('career-handover-demonstrate', 55, 40, 'demonstrate', CAREER_INTERLUDE.demonstrate, [acceptedHandover], 2),
  work('career-handover-share', 55, 40, 'share', CAREER_INTERLUDE.share, [acceptedHandover], 2),
  work('career-handover-missed', 55, 40, 'missed', CAREER_INTERLUDE.missed, [acceptedHandover], 2),
];

interface InterludeChapter {
  ordinary: readonly [{ art: Art; text: string }, { art: Art; text: string }];
  arrival: { art?: Art; text: string };
}

export const INTERLUDE_CHAPTERS: Record<InterludeAge, InterludeChapter> = {
  29: {
    ordinary: [
      { art: 'office', text: '스물아홉에는 일하고 월급으로 살림을 꾸렸다.' },
      { art: 'platform', text: '그해에도 아침 전철은 늘 붐볐다.' },
    ],
    arrival: { text: '몇 해가 지나 서른다섯의 아침을 맞았다.' },
  },
  35: {
    ordinary: [
      { art: 'office', text: '같은 직장에 다니며 서른다섯의 한 해를 보냈다.' },
      { art: 'rain', text: '일하는 날과 집으로 돌아오는 저녁이 이어졌다.' },
    ],
    arrival: { text: '시간이 흘러 마흔다섯의 아침이 왔다.' },
  },
  45: {
    ordinary: [
      { art: 'coworker', text: '마흔다섯에도 같은 회사에서 일을 이어갔다.' },
      { art: 'alley', text: '일을 끝내고 집에 돌아오는 날들이 이어졌다.' },
    ],
    arrival: { text: '몇 해가 더 지나 쉰다섯의 아침을 맞았다.' },
  },
  55: {
    ordinary: [
      { art: 'platform', text: '오래 다닌 회사에서 마지막 출근을 앞두고 있었다.' },
      { art: 'office', text: '마지막 근무를 마치고 그해에 은퇴했다.' },
    ],
    arrival: { art: 'retire', text: '예순일곱의 아침이다. 이제 평일 아침이 내 시간이다.' },
  },
};

export const EMPLOYMENT_INTERLUDE = {
  ordinary: { art: 'alley', text: '골목의 가게들이 하나둘 불을 밝혔다.' },
  home: { art: 'retire', text: '아침 볕이 창가에서 방 안으로 조금씩 옮겨 왔다.' },
  /**
   * 다음 컷(55→67의 아침)이 같은 아침 창가 그림이면 노을 지는 창가 그림과 그에 맞는 문장으로 바꾼다.
   * 아침 컷 바로 앞의 다른 컷(집 정리 등)도 같은 그림이면 그림만 이것으로 바꾼다.
   */
  homeBeforeArrival: { art: 'windowSeat', text: '저녁이면 창가에 앉아 불이 켜지는 집들을 보았다.' },
  arrival: '출근 알람 없이 아침을 맞았다.',
} as const;
