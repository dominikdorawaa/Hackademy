export interface AvatarConfig {
  outfit: string
  hair: string
  hat: string
  skin: string
  hairColor: string
  topColor: string
  bottomColor: string
  shoesColor: string
  hatColor: string
  pose?: string
  finisher?: string
  victoryDance?: string
}

export type ApiDate = string
export type ApiDateTime = string
export type DifficultyLevel = 'EASY' | 'MEDIUM' | 'HARD' | 'INSANE'
export type RoomType = 'CTF' | 'PATH'
export type Role = 'USER' | 'ADMIN' | 'EXPERT'
export type FriendshipStatus = 'NONE' | 'FRIENDS' | 'REQUEST_SENT' | 'REQUEST_RECEIVED' | 'SELF'

export type ApiId = string | number

export type ArenaQuestionCategory = 'WEB' | 'SIECI' | 'KRYPTOGRAFIA' | 'LINUX' | 'OGOLNE' | 'WINDOWS' | 'BLUE_TEAM' | 'CHMURA'

export type ArenaQuestionDifficulty = 'VERY_EASY' | 'EASY' | 'MEDIUM' | 'HARD' | 'VERY_HARD'

export interface ArenaQuestionRequest {
  content: string
  correctAnswer: string
  wrongAnswers: string[]
  category: ArenaQuestionCategory
  difficulty: ArenaQuestionDifficulty
  version?: number
}

export interface ArenaQuestionAdmin extends ArenaQuestionRequest {
  id: number
  version: number
}

export interface ApiError {
  message?: string
  [key: string]: unknown
}

export interface MessageResponse {
  message: string
}

export interface AnswerResponse extends MessageResponse {
  correct?: boolean
  damage?: number
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest extends LoginRequest {
  username: string
}

export interface RoomWriteRequest {
  title: string
  description: string
  shortDescription?: string | null
  difficulty: DifficultyLevel
  category: string
  points: number
  requiresVpn: boolean
  roomType?: RoomType
}

export interface PathMetaRequest {
  title: string
  description: string
  bannerUrl: string | null
}

export interface CreatePathRequest extends PathMetaRequest {
  roomIds: number[]
}

export interface ChallengeRequest {
  targetUsername: string
}

export interface Challenge {
  challengerAvatar?: AvatarConfig | null
  targetAvatar?: AvatarConfig | null
  id: string
  challengerId: number
  challengerUsername: string
  targetId: number
  targetUsername: string
  createdAt: ApiDateTime
  expiresAt: number
  challengerElo?: number | null
  targetElo?: number | null
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'EXPIRED' | 'MISSED'
}

export interface BattleQuestion {
  id: number
  content: string
  category: string
  answers: string[]
}

export interface RoundResult {
  round: number
  questionId: number
  content: string
  answers: string[]
  correctAnswer: number
  choices: Record<string, number>
  damage: Record<string, number>
}

export interface GameSession {
  player1Avatar?: AvatarConfig | null
  player2Avatar?: AvatarConfig | null
  id: string
  player1Id: number
  player1Username: string
  player1Elo: number | null
  player2Id: number
  player2Username: string
  player2Elo: number | null
  startTime: ApiDateTime
  status: 'ACTIVE' | 'FINISHED'
  winnerId: number | null
  finishReason: 'KNOCKOUT' | 'ROUNDS' | 'SURRENDER' | 'DISCONNECT' | 'ABANDONED' | 'CANCELLED' | null
  player1EloChange: number | null
  player2EloChange: number | null
  round: number
  totalRounds: number
  roundMillis?: number
  phase: 'INTRO' | 'QUESTION' | 'REVEAL'
  roundEndsAt: number
  nextRoundAt: number
  serverTime: number
  hp: Record<string, number>
  answeredBy: number[]
  question: BattleQuestion | null
  lastRound: RoundResult | null
  reactions?: ArenaReaction[]
  pause?: ArenaPause | null
  pausesUsed?: number[]
  absences?: Record<string, ArenaAbsence>
  intro?: Record<string, ArenaIntroCard>
  finishedAt?: number
}

export interface ArenaIntroCard {
  games: number
  wins: number
  losses: number
  streak: number
  recent: ('WIN' | 'LOSS' | 'DRAW')[]
  rank: number
}

export interface ArenaPause {
  players: number[]
  startedAt: number
  endsAt: number
}

export interface ArenaAbsence {
  reason: 'LEFT' | 'DISCONNECTED'
  since: number
}

export interface ArenaReaction {
  id: number
  senderId: number
  reaction: string
  sentAt: number
}

export type BugReportSource = 'ROOM' | 'ARENA' | 'LAB'
export type BugReportStatus = 'OPEN' | 'RESOLVED'

export interface BugReportRequest {
  source: BugReportSource
  roomId?: number
  taskId?: number
  gameId?: string
  lessonId?: string
  pagePath?: string
  description: string
}

export interface BugReportAdmin {
  id: number
  reporterUsername: string | null
  source: BugReportSource
  roomId: number | null
  roomTitle: string | null
  taskId: number | null
  taskTitle: string | null
  gameId: string | null
  lessonId: string | null
  pagePath: string | null
  description: string
  status: BugReportStatus
  createdAt: ApiDateTime
  resolvedAt: ApiDateTime | null
}

export interface ActivityDto {
  date: ApiDate
  count: number
}

export interface BadgeDto {
  id: number
  name: string
  description: string
  icon: string
  earnedAt: ApiDateTime | null
  earned: boolean
  rarityPercentage: number
  progress?: {
    current: number
    target: number
    conditionType: 'POINTS' | 'STREAK' | 'SOLVED_COUNT' | 'FRIENDS_COUNT'
  } | null
}

export interface FriendDto {
  avatar?: AvatarConfig | null
  id: number
  username: string
  points: number
  streak: number
  online: boolean
  activity?: 'DUEL' | 'ARENA_QUEUE' | 'ROOM' | null
  activityRoom?: string | null
  lastSeenAt?: number | null
  winsAgainst?: number
  lossesAgainst?: number
}

export interface FriendRequestDto {
  avatar?: AvatarConfig | null
  id: number
  requesterUsername: string
  createdAt: ApiDateTime
}

export interface HintDto {
  id: number
  order: number
  description?: string
}

export interface PathRoomMiniDto {
  id: number
  title: string
  solved: boolean
  locked: boolean
  requiresVpn: boolean
}

export interface PathRoomsMiniResponse {
  pathId: number
  rooms: PathRoomMiniDto[]
}

export interface PathSummaryDto {
  published?: boolean;
  contentRevision?: number;
  id: number
  title: string
  description: string
  bannerUrl: string | null
  hasBanner: boolean
  roomsCount: number
  enrolled: boolean
  systemKey?: string | null
}

export interface PathProgressDto {
  id: number
  title: string
  description: string
  bannerUrl: string | null
  totalRooms: number
  solvedRooms: number
  completed: boolean
}

export type PathUnlockMode = 'OPEN' | 'CHAPTER' | 'ROOM'

export interface PathChapterDto {
  id: number
  title: string
  totalRooms: number
  solvedRooms: number
  locked?: boolean
  premium?: boolean
  rooms: RoomSummaryDto[]
}

export interface PathDetailDto {
  id: number
  title: string
  description: string
  bannerUrl: string | null
  hasBanner: boolean
  enrolled: boolean
  unlockMode?: PathUnlockMode
  rooms: RoomSummaryDto[]
  chapters: PathChapterDto[]
}

export interface PathChapterAdminDto {
  id: number
  title: string
  roomIds: number[]
}

export interface PathAdminDetailDto {
  published?: boolean;
  contentRevision?: number;
  id: number
  title: string
  description: string
  bannerUrl: string | null
  hasBanner: boolean
  revision: number
  unlockMode?: PathUnlockMode
  chapters: PathChapterAdminDto[]
  systemKey?: string | null
}

export interface ChapterRequest {
  id: number | null
  title: string
  roomIds: number[]
}

export interface UpdatePathChaptersRequest {
  revision: number
  chapters: ChapterRequest[]
}


export interface RoomTaskAdminDto {
  id: number
  title: string
  content: string
  question: string | null
  answer: string | null
  hints: string[]
}

export interface RoomTasksAdminDto {
  revision: number
  tasks: RoomTaskAdminDto[]
}

export interface RoomTaskRequest {
  id: number | null
  title: string
  content: string
  question: string | null
  answer: string | null
  hints?: string[]
}

export type StatsRange = 7 | 30 | 90

export interface AdminStatsDto {
  totals: {
    users: number
    solves: number
    activeThisWeek: number
    openBugReports: number
  }
  rangeDays: StatsRange
  timeline: { date: ApiDate; registrations: number; solves: number }[]
  solvesBySource: { key: string; label: string; count: number }[]
  recentSolves: {
    username: string
    roomId: number
    roomTitle: string
    pathTitle: string | null
    solvedAt: ApiDateTime
  }[]
}

export interface RoomTaskDto {
  id: number
  title: string
  content: string
  question: string | null
  requiresAnswer: boolean
  completed: boolean
  hints: HintDto[]
}

export interface RoomSummaryDto {
  id: number
  title: string
  shortDescription: string
  difficulty: DifficultyLevel
  category: string
  points: number
  solutionsCount: number
  solved: boolean
  locked: boolean
  premium?: boolean
  requiresVpn: boolean
  roomType: RoomType
  createdAt: ApiDateTime
}

export interface RoomDetailDto {
  id: number
  title: string
  description: string
  shortDescription: string
  difficulty: DifficultyLevel
  roomType: RoomType
  points: number
  solutionsCount: number
  createdAt: ApiDateTime
  solved: boolean
  requiresVpn: boolean
  fileName: string | null
  tasks: RoomTaskDto[]
}

export interface RoomDto {
  id: number
  title: string
  description: string
  shortDescription: string
  difficulty: DifficultyLevel
  category: string
  points: number
  solutionsCount: number
  solved: boolean
  requiresVpn: boolean
  createdAt: ApiDateTime
  updatedAt: ApiDateTime | null
}

export interface RoomAdminSummaryDto {
  contentRevision?: number;
  id: number
  title: string
  category: string
  difficulty: DifficultyLevel
  points: number
  requiresVpn: boolean
  roomType: RoomType
  paths: RoomPathDto[]
}

export interface RoomPathDto {
  id: number
  title: string
  published: boolean
}

export interface RoomAdminDto {
  contentRevision?: number;
  id: number
  title: string
  description: string
  shortDescription: string
  difficulty: DifficultyLevel
  category: string
  points: number
  solutionsCount: number
  requiresVpn: boolean
  roomType: RoomType
  createdAt: ApiDateTime
  updatedAt: ApiDateTime | null
}

export interface SolveRoomResponse {
  success: boolean
  message: string
  pointsEarned: number
  newBadges: BadgeDto[]
}

export interface RecentSolvedRoomDto {
  roomId: number
  title: string
  difficulty: DifficultyLevel
  points: number
  solvedAt: ApiDateTime
}

export interface RankingEntry {
  premium?: boolean
  avatar?: AvatarConfig | null
  rankPoints: number | null
  rankElo: number | null
  username: string
  points: number
  elo: number
}

export interface RankingUser {
  avatar?: AvatarConfig | null
  tagline?: string
  interests?: string[]
  featuredBadgeIds?: number[]
  id: number
  username: string
  email: string
  role: Role
  points: number
  streak: number
  bio: string
  createdAt: ApiDateTime
}

export interface RankingSummaryDto {
  ranking: RankingEntry[]
  user: RankingUser | null
  myRank: RankingEntry | null
}

export interface DashboardUser extends RankingUser {
  premium?: boolean
  elo?: number
  hasVpnAccess: boolean
  onboarding?: OnboardingState
  notificationPreferences?: import('../services/userApi').NotificationPreferences
}

export interface DashboardSummaryDto {
  user: DashboardUser
  myRank: RankingEntry | null
  ranking: RankingEntry[]
  recentSolved: RecentSolvedRoomDto[]
  activeSecondsThisWeek: number
  badgesEarnedCount: number
  friendsCount: number
  recommendedPath: PathSummaryDto | null
  pathsProgress: PathProgressDto[]
  currentPath: PathProgressDto | null
  currentPathRoomsMini: PathRoomMiniDto[]
}

export interface UserAdminView {
  id: number
  username: string
  email: string
  role: Role
  createdAt: ApiDateTime
}

export interface ProfilePortfolioDto {
  practiceAreas: { category: string; solvedRooms: number }[];
  completedPaths: { id: number; title: string; roomsCount: number }[];
}

export interface UserProfileDto {
  premium?: boolean
  avatar?: AvatarConfig | null
  tagline?: string
  interests?: string[]
  featuredBadgeIds?: number[]
  username: string
  points: number
  elo: number
  role: Role
  createdAt: ApiDateTime
  streak: number
  bio: string | null
  badges: BadgeDto[]
}

export interface ProfileStatsDto {
  completedPaths: number
  solvedRooms: number
  unlockedHints: number
  earnedBadges: number
  arenaRating: number
}

export interface UserSearchDto {
  avatar?: AvatarConfig | null
  id: number
  username: string
  points: number
  friendshipStatus: FriendshipStatus
  winsAgainst: number
  lossesAgainst: number
}

export type TourStatus = 'PENDING' | 'COMPLETED' | 'SKIPPED'

export interface OnboardingState {
  avatarConfirmed: boolean
  tourStatus: TourStatus
}

export type ShopCategory = 'DANCE' | 'OUTFIT' | 'QUICK_CHAT'

export interface ShopItem {
  id: string
  category: ShopCategory
  reference: string
  price: number
  owned: boolean
}

export interface CoinPackage {
  id: string
  coins: number
  priceMinor: number
  currency: string
}

export type TopUpMode = 'off' | 'test' | 'live'

export interface ShopState {
  balance: number
  items: ShopItem[]
  packages: CoinPackage[]
  topUps: TopUpMode
}

export interface TopUpOrder {
  id: number
  packageId: string
  coins: number
  priceMinor: number
  currency: string
  status: 'PENDING' | 'PAID' | 'CANCELLED'
  redirectUrl: string | null
  test: boolean
}

export interface SubscriptionState {
  active: boolean
  staff: boolean
  activeUntil: ApiDateTime | null
  plan: { id: string; days: number; coins: number; priceMinor: number; currency: string }
  payments: TopUpMode
  arena: { dailyLimit: number; playedToday: number; remaining: number | null }
}

export interface SubscriptionOrder {
  id: number
  planId: string
  days: number
  coins: number
  priceMinor: number
  currency: string
  status: 'PENDING' | 'PAID' | 'CANCELLED'
  redirectUrl: string | null
  test: boolean
}

export type PromoCodeStatus = 'ACTIVE' | 'DISABLED' | 'EXPIRED' | 'USED_UP'

export interface PromoCode {
  id: number
  code: string
  days: number
  maxUses: number | null
  usedCount: number
  expiresOn: string | null
  active: boolean
  status: PromoCodeStatus
  createdAt: ApiDateTime
}

export interface PromoCodeUpdateRequest {
  days: number
  maxUses: number | null
  expiresOn: string | null
  active: boolean
}

export type PromoCodeCreateRequest = Omit<PromoCodeUpdateRequest, 'active'> & { code: string }

export type WalletTransactionKind ='PURCHASE' | 'TOP_UP' | 'ADMIN' | 'SUBSCRIPTION'

export interface WalletTransaction {
  id: number
  amount: number
  balanceAfter: number
  kind: WalletTransactionKind
  itemId: string | null
  orderId: number | null
  reason: string | null
  adminUsername: string | null
  createdAt: string
}

export interface WalletAdmin {
  userId: number
  username: string
  balance: number
  transactions: WalletTransaction[]
}

export type ArenaMatchResult = 'WIN' | 'LOSS' | 'DRAW'

export interface ArenaMatchSummary {
  id: number
  opponentName: string
  opponentAvatar?: AvatarConfig | null
  result: ArenaMatchResult
  eloChange: number
  finishedAt: ApiDateTime
}

export interface ArenaMatchPage {
  items: ArenaMatchSummary[]
  hasMore: boolean
}

export interface ArenaMatchRound {
  round: number
  content: string
  category: string
  difficulty?: string | null
  answers: string[]
  correctAnswer: number
  choice: number | null
  answerMillis: number | null
  opponentChoice: number | null
  opponentAnswerMillis: number | null
  hpAfter: number
  opponentHpAfter: number
}

export interface ArenaMatchDetail {
  summary: ArenaMatchSummary
  finishReason?: string | null
  eloBefore?: number | null
  opponentElo?: number | null
  hp?: number | null
  opponentHp?: number | null
  durationSeconds?: number | null
  rounds: ArenaMatchRound[]
}
