'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import {
  listSchedules,
  getScheduleLogs,
  pauseSchedule,
  resumeSchedule,
  cronToHuman,
} from '@/lib/scheduler'
import type { Schedule, ExecutionLog } from '@/lib/scheduler'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import {
  RiDashboardLine,
  RiStockLine,
  RiHistoryLine,
  RiSettings4Line,
  RiAddLine,
  RiDeleteBinLine,
  RiPlayCircleLine,
  RiPauseCircleLine,
  RiRefreshLine,
  RiMailLine,
  RiTimeLine,
  RiSearchLine,
  RiArrowUpLine,
  RiArrowDownLine,
  RiCloseCircleLine,
  RiArrowRightSLine,
  RiCheckboxCircleLine,
  RiErrorWarningLine,
  RiCalendarScheduleLine,
  RiLineChartLine,
} from 'react-icons/ri'

// ============================================================================
// CONSTANTS
// ============================================================================

const MANAGER_AGENT_ID = '699833616845a1d1b8a25962'
const SCHEDULE_ID = '69983368399dfadeac37c8be'

const LS_WATCHLIST = 'stockpulse_watchlist'
const LS_SETTINGS = 'stockpulse_settings'
const LS_HISTORY = 'stockpulse_history'

const DEFAULT_WATCHLIST: WatchlistItem[] = [
  { ticker: 'AAPL', name: 'Apple Inc.', dateAdded: '2025-01-15' },
  { ticker: 'TSLA', name: 'Tesla Inc.', dateAdded: '2025-01-15' },
  { ticker: 'NVDA', name: 'NVIDIA Corporation', dateAdded: '2025-01-15' },
]

const DEFAULT_SETTINGS: AppSettings = {
  email: '',
  deliveryHour: '7',
  timezone: 'America/New_York',
  emailEnabled: true,
}

const TIMEZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Anchorage',
  'Pacific/Honolulu',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Kolkata',
  'Australia/Sydney',
]

type NavSection = 'dashboard' | 'watchlist' | 'history' | 'settings'

// ============================================================================
// INTERFACES
// ============================================================================

interface WatchlistItem {
  ticker: string
  name: string
  dateAdded: string
}

interface AppSettings {
  email: string
  deliveryHour: string
  timezone: string
  emailEnabled: boolean
}

interface PortfolioSummary {
  overall_sentiment: string
  market_themes: string
  analysis_date: string
  stocks_analyzed: string
}

interface StockAnalysis {
  ticker: string
  company_name: string
  current_price: string
  daily_change: string
  recommendation: string
  confidence: string
  recommendation_reasoning: string
  price_summary: string
  technical_summary: string
  sentiment_overview: string
  sentiment_score: string
  fundamental_highlights: string
  valuation: string
  key_risks: string
  key_catalysts: string
}

interface CoordinatorResponse {
  portfolio_summary: PortfolioSummary
  stock_analyses: StockAnalysis[]
  email_status: string
  briefing_summary: string
}

interface HistoryEntry {
  id: string
  timestamp: string
  data: CoordinatorResponse
}

// ============================================================================
// SAMPLE DATA
// ============================================================================

const SAMPLE_DATA: CoordinatorResponse = {
  portfolio_summary: {
    overall_sentiment: 'Cautiously Bullish',
    market_themes: 'AI infrastructure spending accelerates; EV adoption reaches inflection point; Consumer tech shows resilience despite macro headwinds',
    analysis_date: '2025-02-20',
    stocks_analyzed: 'AAPL, TSLA, NVDA',
  },
  stock_analyses: [
    {
      ticker: 'AAPL',
      company_name: 'Apple Inc.',
      current_price: '$242.35',
      daily_change: '+1.24%',
      recommendation: 'HOLD',
      confidence: '78%',
      recommendation_reasoning: 'Apple maintains strong fundamentals with growing services revenue, but iPhone growth faces near-term headwinds from China competition. Vision Pro adoption remains uncertain.',
      price_summary: 'Trading near 52-week high of $248.50. Support at $230, resistance at $250. Volume trending below 30-day average.',
      technical_summary: 'RSI at 58 (neutral). MACD showing bullish crossover. 50-day MA above 200-day MA indicating uptrend continuation. Bollinger Bands narrowing suggests imminent breakout.',
      sentiment_overview: 'Institutional sentiment is moderately positive. Recent analyst upgrades from Goldman Sachs and Morgan Stanley. Social media sentiment neutral to slightly positive.',
      sentiment_score: '0.62',
      fundamental_highlights: 'Revenue: $394B TTM (+8% YoY). Services revenue grew 14% to $96B. Gross margin expanded to 46.9%. $67B in free cash flow. $162B cash on hand.',
      valuation: 'P/E: 32.4x (above 5yr avg of 28x). PEG ratio: 2.1x. EV/EBITDA: 26.8x. Dividend yield: 0.44%.',
      key_risks: 'China regulatory risks; smartphone market saturation; Vision Pro mass adoption uncertainty; antitrust scrutiny in App Store practices',
      key_catalysts: 'AI integration into iOS 19; foldable iPhone rumors for 2026; India manufacturing expansion; services bundle growth',
    },
    {
      ticker: 'TSLA',
      company_name: 'Tesla Inc.',
      current_price: '$338.12',
      daily_change: '-2.15%',
      recommendation: 'BUY',
      confidence: '72%',
      recommendation_reasoning: 'Despite near-term margin pressure from price cuts, Tesla autonomous driving progress and energy storage growth provide significant upside catalysts. Robotaxi launch expected H2 2025.',
      price_summary: 'Down from recent high of $365. Key support at $310. Elevated volume on sell-off suggests institutional repositioning rather than panic selling.',
      technical_summary: 'RSI at 42 (approaching oversold). MACD in bearish territory. Price testing 50-day MA. Fibonacci retracement at 38.2% level provides support.',
      sentiment_overview: 'Mixed sentiment. Bull case centered on FSD and robotaxi. Bear case focuses on margin compression and increased EV competition from Chinese manufacturers.',
      sentiment_score: '0.48',
      fundamental_highlights: 'Revenue: $97B TTM (+12% YoY). Automotive margins compressed to 17.8%. Energy storage grew 67% to $8.2B. Deliveries: 1.85M vehicles.',
      valuation: 'P/E: 68.5x. Forward P/E: 42x. P/S: 8.2x. Market cap reflects significant future optionality premium.',
      key_risks: 'Margin compression from price wars; regulatory changes to EV credits; CEO distraction risks; Chinese EV competition intensifying',
      key_catalysts: 'Robotaxi launch; FSD licensing deals; Megapack demand surge; new affordable model under $30K; Optimus humanoid robot progress',
    },
    {
      ticker: 'NVDA',
      company_name: 'NVIDIA Corporation',
      current_price: '$875.40',
      daily_change: '+3.47%',
      recommendation: 'BUY',
      confidence: '85%',
      recommendation_reasoning: 'NVIDIA dominates AI accelerator market with 80%+ market share. Blackwell architecture demand exceeds supply. Data center revenue trajectory remains exceptional with multi-year visibility.',
      price_summary: 'Surging toward all-time high of $920. Strong volume confirms momentum. Multiple support levels established at $800, $750, $700.',
      technical_summary: 'RSI at 71 (overbought but in strong uptrend). MACD strongly bullish. All moving averages aligned bullishly. Relative strength vs SPX at all-time high.',
      sentiment_overview: 'Overwhelmingly positive sentiment across institutional and retail investors. Every major bank has Buy/Overweight rating. AI capex cycle shows no signs of slowing.',
      sentiment_score: '0.89',
      fundamental_highlights: 'Revenue: $130B TTM (+122% YoY). Data center revenue: $104B (+156%). Gross margin: 73.5%. Operating cash flow: $62B. R&D investment: $12B.',
      valuation: 'P/E: 45.2x. Forward P/E: 32x. PEG: 0.8x (attractive). EV/Revenue: 28x. Premium justified by growth rate.',
      key_risks: 'Customer concentration in hyperscalers; export controls to China tightening; custom ASIC competition from Google/Amazon; potential demand air pocket post-buildout',
      key_catalysts: 'Blackwell Ultra launch; sovereign AI spending; inference market expansion; automotive AI adoption; edge AI deployment; Omniverse enterprise traction',
    },
  ],
  email_status: 'Morning briefing sent successfully to user@example.com',
  briefing_summary: 'Market shows cautiously bullish posture led by AI infrastructure. NVDA remains strongest conviction pick. TSLA presents asymmetric upside with robotaxi catalyst. AAPL steady but lacks near-term spark. Recommend maintaining diversified exposure with overweight in AI/semiconductor sector.',
}

// ============================================================================
// HELPERS
// ============================================================================

function extractAgentData(result: any): CoordinatorResponse | null {
  if (!result?.response?.result) return null
  let data = result.response.result

  if (typeof data === 'string') {
    try { data = JSON.parse(data) } catch { return null }
  }

  if (data?.portfolio_summary || Array.isArray(data?.stock_analyses)) {
    return data as CoordinatorResponse
  }

  if (data?.result && (data.result?.portfolio_summary || Array.isArray(data.result?.stock_analyses))) {
    return data.result as CoordinatorResponse
  }

  if (data?.response?.result) {
    try {
      const inner = typeof data.response.result === 'string'
        ? JSON.parse(data.response.result)
        : data.response.result
      if (inner?.portfolio_summary || Array.isArray(inner?.stock_analyses)) return inner
    } catch { /* ignore */ }
  }

  return data as CoordinatorResponse
}

function getSentimentColor(sentiment: string): string {
  const s = (sentiment ?? '').toLowerCase()
  if (s.includes('bullish') || s.includes('positive') || s.includes('buy')) return 'text-emerald-400'
  if (s.includes('bearish') || s.includes('negative') || s.includes('sell')) return 'text-red-400'
  return 'text-amber-400'
}

function getSentimentBg(sentiment: string): string {
  const s = (sentiment ?? '').toLowerCase()
  if (s.includes('bullish') || s.includes('positive')) return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
  if (s.includes('bearish') || s.includes('negative')) return 'bg-red-500/15 text-red-400 border-red-500/30'
  return 'bg-amber-500/15 text-amber-400 border-amber-500/30'
}

function getRecommendationStyle(rec: string): string {
  const r = (rec ?? '').toUpperCase()
  if (r === 'BUY') return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
  if (r === 'SELL') return 'bg-red-500/20 text-red-300 border-red-500/40'
  return 'bg-amber-500/20 text-amber-300 border-amber-500/40'
}

function getChangeColor(change: string): boolean {
  return (change ?? '').includes('+') || (change ?? '').startsWith('+')
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9)
}

// ============================================================================
// MARKDOWN RENDERER
// ============================================================================

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-medium text-foreground">{part}</strong>
    ) : (
      <span key={i}>{part}</span>
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-medium text-sm mt-3 mb-1 text-foreground">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-medium text-base mt-3 mb-1 text-foreground">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-medium text-lg mt-4 mb-2 text-foreground">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm text-muted-foreground">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm text-muted-foreground">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-muted-foreground leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ============================================================================
// ERROR BOUNDARY
// ============================================================================

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-medium mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground text-sm tracking-wider uppercase">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

function SidebarNav({
  active,
  onNavigate,
  activeAgentId,
}: {
  active: NavSection
  onNavigate: (s: NavSection) => void
  activeAgentId: string | null
}) {
  const items: { key: NavSection; label: string; icon: React.ReactNode }[] = [
    { key: 'dashboard', label: 'DASHBOARD', icon: <RiDashboardLine className="w-5 h-5" /> },
    { key: 'watchlist', label: 'WATCHLIST', icon: <RiStockLine className="w-5 h-5" /> },
    { key: 'history', label: 'HISTORY', icon: <RiHistoryLine className="w-5 h-5" /> },
    { key: 'settings', label: 'SETTINGS', icon: <RiSettings4Line className="w-5 h-5" /> },
  ]

  return (
    <aside className="fixed left-0 top-0 h-full w-60 bg-[hsl(var(--sidebar-background))] border-r border-[hsl(var(--sidebar-border))] flex flex-col z-40">
      <div className="px-6 pt-8 pb-6">
        <div className="flex items-center gap-3">
          <RiLineChartLine className="w-7 h-7 text-primary" />
          <div>
            <h1 className="text-lg font-medium tracking-[0.2em] uppercase text-[hsl(var(--sidebar-foreground))]">StockPulse</h1>
            <p className="text-[10px] tracking-[0.3em] uppercase text-muted-foreground">Daily Analysis</p>
          </div>
        </div>
      </div>
      <Separator className="bg-[hsl(var(--sidebar-border))]" />
      <nav className="flex-1 px-3 py-6 space-y-1">
        {items.map((item) => (
          <button
            key={item.key}
            onClick={() => onNavigate(item.key)}
            className={`w-full flex items-center gap-3 px-4 py-3 text-xs tracking-[0.15em] uppercase transition-all duration-200 ${active === item.key ? 'bg-[hsl(var(--sidebar-accent))] text-primary border-l-2 border-primary' : 'text-[hsl(var(--sidebar-foreground))] hover:bg-[hsl(var(--sidebar-accent))] hover:text-primary border-l-2 border-transparent'}`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>
      <Separator className="bg-[hsl(var(--sidebar-border))]" />
      <div className="px-4 py-4">
        <div className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-2">Agent Status</div>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${activeAgentId ? 'bg-primary animate-pulse' : 'bg-muted-foreground/40'}`} />
          <span className="text-[10px] tracking-wider text-muted-foreground">
            {activeAgentId ? 'Analyzing...' : 'Ready'}
          </span>
        </div>
        <p className="text-[9px] text-muted-foreground mt-1 tracking-wider">Coordinator Agent</p>
      </div>
    </aside>
  )
}

function StockCard({
  stock,
  onClick,
}: {
  stock: StockAnalysis
  onClick: () => void
}) {
  const isPositive = getChangeColor(stock?.daily_change ?? '')
  return (
    <Card className="border-border hover:border-primary/40 transition-all duration-300 cursor-pointer group" onClick={onClick}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base tracking-[0.15em] font-medium">{stock?.ticker ?? 'N/A'}</CardTitle>
            <CardDescription className="text-[10px] tracking-[0.1em] uppercase mt-1">{stock?.company_name ?? ''}</CardDescription>
          </div>
          <Badge className={`text-[10px] tracking-wider uppercase border ${getRecommendationStyle(stock?.recommendation ?? '')}`}>
            {stock?.recommendation ?? 'N/A'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pb-3">
        <div className="flex items-end justify-between mb-3">
          <div>
            <p className="text-2xl font-light tracking-wider">{stock?.current_price ?? '--'}</p>
          </div>
          <div className={`flex items-center gap-1 text-sm ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
            {isPositive ? <RiArrowUpLine className="w-4 h-4" /> : <RiArrowDownLine className="w-4 h-4" />}
            <span className="tracking-wider">{stock?.daily_change ?? '0.00%'}</span>
          </div>
        </div>
        <Separator className="mb-3" />
        <div className="flex items-center justify-between">
          <Badge className={`text-[9px] tracking-wider border ${getSentimentBg(stock?.sentiment_overview ?? '')}`}>
            {(stock?.sentiment_overview ?? '').length > 30 ? (stock.sentiment_overview.substring(0, 30) + '...') : (stock?.sentiment_overview ?? 'Neutral')}
          </Badge>
          <div className="flex items-center gap-1 text-muted-foreground group-hover:text-primary transition-colors">
            <span className="text-[10px] tracking-wider uppercase">Details</span>
            <RiArrowRightSLine className="w-4 h-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function StockDetailModal({
  stock,
  open,
  onClose,
}: {
  stock: StockAnalysis | null
  open: boolean
  onClose: () => void
}) {
  if (!stock) return null
  const isPositive = getChangeColor(stock?.daily_change ?? '')

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden bg-card border-border">
        <DialogHeader>
          <div className="flex items-center justify-between pr-8">
            <div>
              <DialogTitle className="text-xl tracking-[0.2em] font-medium">{stock?.ticker ?? ''}</DialogTitle>
              <DialogDescription className="text-xs tracking-[0.15em] uppercase mt-1">{stock?.company_name ?? ''}</DialogDescription>
            </div>
            <div className="text-right">
              <p className="text-2xl font-light tracking-wider">{stock?.current_price ?? '--'}</p>
              <p className={`text-sm flex items-center justify-end gap-1 ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
                {isPositive ? <RiArrowUpLine className="w-3 h-3" /> : <RiArrowDownLine className="w-3 h-3" />}
                {stock?.daily_change ?? ''}
              </p>
            </div>
          </div>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] pr-4">
          <div className="space-y-6 pb-4">
            {/* Recommendation & Confidence */}
            <div className="flex items-center gap-4">
              <Badge className={`px-4 py-1.5 text-xs tracking-[0.15em] uppercase border ${getRecommendationStyle(stock?.recommendation ?? '')}`}>
                {stock?.recommendation ?? 'N/A'}
              </Badge>
              <span className="text-sm text-muted-foreground tracking-wider">Confidence: {stock?.confidence ?? 'N/A'}</span>
            </div>

            {/* Reasoning */}
            <div>
              <h4 className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-2">Recommendation Reasoning</h4>
              {renderMarkdown(stock?.recommendation_reasoning ?? '')}
            </div>

            <Separator />

            {/* Price & Technical */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-2">Price Summary</h4>
                {renderMarkdown(stock?.price_summary ?? '')}
              </div>
              <div>
                <h4 className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-2">Technical Analysis</h4>
                {renderMarkdown(stock?.technical_summary ?? '')}
              </div>
            </div>

            <Separator />

            {/* Sentiment */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">Sentiment Overview</h4>
                <Badge variant="outline" className="text-[10px] tracking-wider">Score: {stock?.sentiment_score ?? 'N/A'}</Badge>
              </div>
              {renderMarkdown(stock?.sentiment_overview ?? '')}
            </div>

            <Separator />

            {/* Fundamentals & Valuation */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-2">Fundamental Highlights</h4>
                {renderMarkdown(stock?.fundamental_highlights ?? '')}
              </div>
              <div>
                <h4 className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-2">Valuation</h4>
                {renderMarkdown(stock?.valuation ?? '')}
              </div>
            </div>

            <Separator />

            {/* Risks & Catalysts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-[10px] tracking-[0.2em] uppercase text-red-400/70 mb-2">Key Risks</h4>
                {renderMarkdown(stock?.key_risks ?? '')}
              </div>
              <div>
                <h4 className="text-[10px] tracking-[0.2em] uppercase text-emerald-400/70 mb-2">Key Catalysts</h4>
                {renderMarkdown(stock?.key_catalysts ?? '')}
              </div>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}

function SkeletonCards() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[0, 1, 2].map((i) => (
        <Card key={i} className="border-border">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <Skeleton className="h-5 w-16 mb-2" />
                <Skeleton className="h-3 w-28" />
              </div>
              <Skeleton className="h-5 w-12" />
            </div>
          </CardHeader>
          <CardContent>
            <Skeleton className="h-8 w-24 mb-3" />
            <Skeleton className="h-3 w-full mb-2" />
            <Skeleton className="h-3 w-3/4" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

// ============================================================================
// SCREEN: DASHBOARD
// ============================================================================

function DashboardScreen({
  analysisData,
  loading,
  error,
  onRunAnalysis,
  onStockClick,
  showSample,
  analysisProgress,
}: {
  analysisData: CoordinatorResponse | null
  loading: boolean
  error: string | null
  onRunAnalysis: () => void
  onStockClick: (stock: StockAnalysis) => void
  showSample: boolean
  analysisProgress: string
}) {
  const data = showSample ? SAMPLE_DATA : analysisData
  const stocks = Array.isArray(data?.stock_analyses) ? data.stock_analyses : []
  const summary = data?.portfolio_summary

  return (
    <div className="space-y-8">
      {/* Summary Banner */}
      {summary ? (
        <Card className="border-border bg-card">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <RiCalendarScheduleLine className="w-4 h-4 text-muted-foreground" />
                  <span className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">
                    Analysis Date: {summary?.analysis_date ?? 'N/A'}
                  </span>
                </div>
                <div className="flex items-center gap-4 mb-3">
                  <span className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">Overall Sentiment:</span>
                  <span className={`text-sm font-medium tracking-wider ${getSentimentColor(summary?.overall_sentiment ?? '')}`}>
                    {summary?.overall_sentiment ?? 'N/A'}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground tracking-wider leading-relaxed">{summary?.market_themes ?? ''}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <Badge variant="outline" className="text-[10px] tracking-[0.15em]">
                  {summary?.stocks_analyzed ?? '0'} Stocks
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : !loading ? (
        <Card className="border-border border-dashed">
          <CardContent className="p-12 text-center">
            <RiLineChartLine className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-sm font-medium tracking-[0.15em] uppercase mb-2">No Analysis Yet</h3>
            <p className="text-xs text-muted-foreground tracking-wider mb-6">Add tickers to your watchlist and run your first analysis</p>
            <Button onClick={onRunAnalysis} className="bg-primary text-primary-foreground hover:bg-primary/90 tracking-[0.15em] uppercase text-xs px-6">
              <RiPlayCircleLine className="w-4 h-4 mr-2" />
              Run Analysis Now
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {/* Loading State */}
      {loading && (
        <div className="space-y-6">
          <Card className="border-primary/30 bg-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-3 h-3 rounded-full bg-primary animate-pulse" />
                <div>
                  <p className="text-sm font-medium tracking-[0.1em]">Analysis in Progress</p>
                  <p className="text-xs text-muted-foreground tracking-wider mt-1">{analysisProgress}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <SkeletonCards />
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <Card className="border-red-500/30">
          <CardContent className="p-4 flex items-center gap-3">
            <RiErrorWarningLine className="w-5 h-5 text-red-400 flex-shrink-0" />
            <div>
              <p className="text-sm text-red-400 tracking-wider">Analysis Failed</p>
              <p className="text-xs text-muted-foreground mt-1">{error}</p>
            </div>
            <Button variant="outline" size="sm" className="ml-auto text-xs tracking-wider" onClick={onRunAnalysis}>
              <RiRefreshLine className="w-3 h-3 mr-1" /> Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Stock Cards Grid */}
      {!loading && stocks.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stocks.map((stock, idx) => (
            <StockCard key={stock?.ticker ?? idx} stock={stock} onClick={() => onStockClick(stock)} />
          ))}
        </div>
      )}

      {/* Briefing Summary */}
      {data?.briefing_summary && (
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs tracking-[0.2em] uppercase font-medium text-muted-foreground">Briefing Summary</CardTitle>
          </CardHeader>
          <CardContent>
            {renderMarkdown(data.briefing_summary)}
          </CardContent>
        </Card>
      )}

      {/* Email Status */}
      {data?.email_status && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground tracking-wider">
          <RiMailLine className="w-4 h-4" />
          <span>{data.email_status}</span>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// SCREEN: WATCHLIST
// ============================================================================

function WatchlistScreen({
  watchlist,
  onAdd,
  onRemove,
}: {
  watchlist: WatchlistItem[]
  onAdd: (ticker: string, name: string) => void
  onRemove: (ticker: string) => void
}) {
  const [tickerInput, setTickerInput] = useState('')
  const [nameInput, setNameInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  const handleAdd = () => {
    if (!tickerInput.trim()) return
    onAdd(tickerInput.trim().toUpperCase(), nameInput.trim() || tickerInput.trim().toUpperCase())
    setTickerInput('')
    setNameInput('')
  }

  const filtered = Array.isArray(watchlist) ? watchlist.filter((w) => {
    if (!searchQuery) return true
    const q = searchQuery.toLowerCase()
    return (w?.ticker ?? '').toLowerCase().includes(q) || (w?.name ?? '').toLowerCase().includes(q)
  }) : []

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-medium tracking-[0.2em] uppercase mb-1">Watchlist</h2>
        <p className="text-xs text-muted-foreground tracking-wider">Manage the tickers included in your daily analysis</p>
      </div>

      {/* Add ticker form */}
      <Card className="border-border">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">Ticker Symbol</Label>
              <Input
                placeholder="e.g. AAPL"
                value={tickerInput}
                onChange={(e) => setTickerInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleAdd() }}
                className="mt-1 bg-secondary border-border text-foreground tracking-wider uppercase"
              />
            </div>
            <div className="flex-1">
              <Label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">Company Name (optional)</Label>
              <Input
                placeholder="e.g. Apple Inc."
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleAdd() }}
                className="mt-1 bg-secondary border-border text-foreground tracking-wider"
              />
            </div>
            <div className="flex items-end">
              <Button onClick={handleAdd} disabled={!tickerInput.trim()} className="bg-primary text-primary-foreground hover:bg-primary/90 tracking-[0.15em] uppercase text-xs px-6">
                <RiAddLine className="w-4 h-4 mr-2" />
                Add
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Search */}
      <div className="relative">
        <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search watchlist..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 bg-secondary border-border text-foreground tracking-wider"
        />
      </div>

      {/* Watchlist Table */}
      <Card className="border-border">
        <CardContent className="p-0">
          <div className="grid grid-cols-[1fr_2fr_1fr_auto] gap-4 px-6 py-3 border-b border-border">
            <span className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">Ticker</span>
            <span className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">Company</span>
            <span className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">Added</span>
            <span className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">Action</span>
          </div>
          {filtered.length === 0 ? (
            <div className="px-6 py-8 text-center">
              <p className="text-xs text-muted-foreground tracking-wider">No tickers found. Add your first ticker above.</p>
            </div>
          ) : (
            filtered.map((item) => (
              <div key={item.ticker} className="grid grid-cols-[1fr_2fr_1fr_auto] gap-4 px-6 py-4 border-b border-border/50 hover:bg-secondary/50 transition-colors items-center">
                <span className="text-sm font-medium tracking-[0.15em]">{item.ticker}</span>
                <span className="text-sm text-muted-foreground tracking-wider">{item.name}</span>
                <span className="text-xs text-muted-foreground tracking-wider">{item.dateAdded}</span>
                <Button variant="ghost" size="sm" onClick={() => onRemove(item.ticker)} className="text-red-400/70 hover:text-red-400 hover:bg-red-500/10">
                  <RiDeleteBinLine className="w-4 h-4" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>
      <p className="text-[10px] text-muted-foreground tracking-[0.15em] uppercase">{filtered.length} ticker{filtered.length !== 1 ? 's' : ''} in watchlist</p>
    </div>
  )
}

// ============================================================================
// SCREEN: HISTORY
// ============================================================================

function HistoryScreen({
  history,
  onSelect,
  onClearAll,
}: {
  history: HistoryEntry[]
  onSelect: (entry: HistoryEntry) => void
  onClearAll: () => void
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const entries = Array.isArray(history) ? history : []

  const filtered = entries.filter((entry) => {
    if (!searchQuery) return true
    const q = searchQuery.toLowerCase()
    const tickers = entry?.data?.portfolio_summary?.stocks_analyzed ?? ''
    const sentiment = entry?.data?.portfolio_summary?.overall_sentiment ?? ''
    const date = entry?.timestamp ?? ''
    return tickers.toLowerCase().includes(q) || sentiment.toLowerCase().includes(q) || date.toLowerCase().includes(q)
  })

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-medium tracking-[0.2em] uppercase mb-1">Analysis History</h2>
          <p className="text-xs text-muted-foreground tracking-wider">Review past analysis reports</p>
        </div>
        {entries.length > 0 && (
          <Button variant="outline" size="sm" onClick={onClearAll} className="text-xs tracking-[0.15em] uppercase text-red-400/70 hover:text-red-400 border-red-500/20 hover:border-red-500/40">
            Clear All
          </Button>
        )}
      </div>

      {/* Search */}
      <div className="relative">
        <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search by date, ticker, or sentiment..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 bg-secondary border-border text-foreground tracking-wider"
        />
      </div>

      {filtered.length === 0 ? (
        <Card className="border-border border-dashed">
          <CardContent className="p-12 text-center">
            <RiHistoryLine className="w-10 h-10 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-xs text-muted-foreground tracking-wider">No analysis history yet. Run your first analysis from the Dashboard.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((entry) => {
            const summary = entry?.data?.portfolio_summary
            const stockCount = Array.isArray(entry?.data?.stock_analyses) ? entry.data.stock_analyses.length : 0
            return (
              <Card
                key={entry.id}
                className="border-border hover:border-primary/40 transition-all duration-300 cursor-pointer"
                onClick={() => onSelect(entry)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-secondary flex items-center justify-center">
                        <RiLineChartLine className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium tracking-wider">{entry?.timestamp ? new Date(entry.timestamp).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Unknown Date'}</p>
                        <p className="text-[10px] tracking-[0.15em] uppercase text-muted-foreground mt-0.5">
                          {stockCount} stock{stockCount !== 1 ? 's' : ''} analyzed
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge className={`text-[9px] tracking-wider border ${getSentimentBg(summary?.overall_sentiment ?? '')}`}>
                        {summary?.overall_sentiment ?? 'N/A'}
                      </Badge>
                      <RiArrowRightSLine className="w-5 h-5 text-muted-foreground" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// SCREEN: SETTINGS
// ============================================================================

function SettingsScreen({
  settings,
  onSave,
  scheduleData,
  scheduleLogs,
  scheduleLoading,
  onToggleSchedule,
  onRefreshSchedule,
}: {
  settings: AppSettings
  onSave: (s: AppSettings) => void
  scheduleData: Schedule | null
  scheduleLogs: ExecutionLog[]
  scheduleLoading: boolean
  onToggleSchedule: () => void
  onRefreshSchedule: () => void
}) {
  const [formData, setFormData] = useState<AppSettings>(settings)
  const [saved, setSaved] = useState(false)
  const [scheduleStatus, setScheduleStatus] = useState('')

  useEffect(() => {
    setFormData(settings)
  }, [settings])

  const handleSave = () => {
    onSave(formData)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const handleToggle = async () => {
    setScheduleStatus('Updating schedule...')
    onToggleSchedule()
    setTimeout(() => setScheduleStatus(''), 3000)
  }

  const logs = Array.isArray(scheduleLogs) ? scheduleLogs.slice(0, 5) : []

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-medium tracking-[0.2em] uppercase mb-1">Settings</h2>
        <p className="text-xs text-muted-foreground tracking-wider">Configure your daily briefing delivery</p>
      </div>

      {/* Email Settings */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-sm tracking-[0.15em] uppercase font-medium flex items-center gap-2">
            <RiMailLine className="w-4 h-4 text-primary" />
            Email Delivery
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <Label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">Recipient Email Address</Label>
            <Input
              type="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
              className="mt-2 bg-secondary border-border text-foreground tracking-wider"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">Enable Daily Email</Label>
              <p className="text-[10px] text-muted-foreground mt-1 tracking-wider">Receive analysis briefing via email</p>
            </div>
            <Switch
              checked={formData.emailEnabled}
              onCheckedChange={(checked) => setFormData(prev => ({ ...prev, emailEnabled: checked }))}
            />
          </div>
        </CardContent>
      </Card>

      {/* Schedule Settings */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-sm tracking-[0.15em] uppercase font-medium flex items-center gap-2">
            <RiTimeLine className="w-4 h-4 text-primary" />
            Delivery Schedule
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">Delivery Hour</Label>
              <Select value={formData.deliveryHour} onValueChange={(val) => setFormData(prev => ({ ...prev, deliveryHour: val }))}>
                <SelectTrigger className="mt-2 bg-secondary border-border">
                  <SelectValue placeholder="Select hour" />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 24 }, (_, i) => (
                    <SelectItem key={i} value={String(i)}>
                      {i === 0 ? '12:00 AM' : i < 12 ? `${i}:00 AM` : i === 12 ? '12:00 PM' : `${i - 12}:00 PM`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">Timezone</Label>
              <Select value={formData.timezone} onValueChange={(val) => setFormData(prev => ({ ...prev, timezone: val }))}>
                <SelectTrigger className="mt-2 bg-secondary border-border">
                  <SelectValue placeholder="Select timezone" />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map((tz) => (
                    <SelectItem key={tz} value={tz}>{tz.replace(/_/g, ' ')}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex items-center gap-4">
        <Button onClick={handleSave} className="bg-primary text-primary-foreground hover:bg-primary/90 tracking-[0.15em] uppercase text-xs px-8">
          Save Settings
        </Button>
        {saved && (
          <span className="text-xs text-emerald-400 tracking-wider flex items-center gap-1">
            <RiCheckboxCircleLine className="w-4 h-4" /> Settings saved
          </span>
        )}
      </div>

      <Separator />

      {/* Schedule Management */}
      <Card className="border-border">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm tracking-[0.15em] uppercase font-medium flex items-center gap-2">
              <RiCalendarScheduleLine className="w-4 h-4 text-primary" />
              Schedule Management
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={onRefreshSchedule} disabled={scheduleLoading} className="text-xs tracking-wider">
              <RiRefreshLine className={`w-4 h-4 mr-1 ${scheduleLoading ? 'animate-spin' : ''}`} /> Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {scheduleData ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground block mb-1">Status</span>
                  <Badge className={`text-[10px] tracking-wider border ${scheduleData.is_active ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : 'bg-red-500/15 text-red-400 border-red-500/30'}`}>
                    {scheduleData.is_active ? 'Active' : 'Paused'}
                  </Badge>
                </div>
                <div>
                  <span className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground block mb-1">Schedule</span>
                  <span className="text-sm tracking-wider">{scheduleData.cron_expression ? cronToHuman(scheduleData.cron_expression) : 'N/A'}</span>
                </div>
                <div>
                  <span className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground block mb-1">Next Run</span>
                  <span className="text-sm tracking-wider">{scheduleData.next_run_time ? new Date(scheduleData.next_run_time).toLocaleString() : 'N/A'}</span>
                </div>
                <div>
                  <span className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground block mb-1">Timezone</span>
                  <span className="text-sm tracking-wider">{scheduleData.timezone ?? 'N/A'}</span>
                </div>
              </div>

              <div className="flex items-center gap-4">
                {scheduleData.is_active ? (
                  <Button variant="outline" size="sm" onClick={handleToggle} disabled={scheduleLoading} className="text-xs tracking-[0.15em] uppercase border-red-500/30 text-red-400 hover:text-red-300 hover:border-red-500/50">
                    <RiPauseCircleLine className="w-4 h-4 mr-2" /> Pause Schedule
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" onClick={handleToggle} disabled={scheduleLoading} className="text-xs tracking-[0.15em] uppercase border-emerald-500/30 text-emerald-400 hover:text-emerald-300 hover:border-emerald-500/50">
                    <RiPlayCircleLine className="w-4 h-4 mr-2" /> Resume Schedule
                  </Button>
                )}
                {scheduleStatus && (
                  <span className="text-xs text-muted-foreground tracking-wider">{scheduleStatus}</span>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3">
              {scheduleLoading ? (
                <>
                  <div className="w-3 h-3 rounded-full bg-primary animate-pulse" />
                  <span className="text-xs text-muted-foreground tracking-wider">Loading schedule...</span>
                </>
              ) : (
                <>
                  <RiErrorWarningLine className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground tracking-wider">Schedule not found. Refresh to try again.</span>
                </>
              )}
            </div>
          )}

          {/* Execution Logs */}
          {logs.length > 0 && (
            <div>
              <Separator className="mb-4" />
              <h4 className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-3">Recent Executions</h4>
              <div className="space-y-2">
                {logs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between px-4 py-2.5 bg-secondary/50 border border-border/50">
                    <div className="flex items-center gap-3">
                      {log.success ? (
                        <RiCheckboxCircleLine className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <RiCloseCircleLine className="w-4 h-4 text-red-400" />
                      )}
                      <span className="text-xs tracking-wider">
                        {log.executed_at ? new Date(log.executed_at).toLocaleString() : 'Unknown'}
                      </span>
                    </div>
                    <Badge variant="outline" className={`text-[9px] tracking-wider ${log.success ? 'text-emerald-400 border-emerald-500/30' : 'text-red-400 border-red-500/30'}`}>
                      {log.success ? 'Success' : 'Failed'}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================================
// MAIN PAGE COMPONENT
// ============================================================================

export default function Page() {
  // Navigation
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard')

  // Sample Data Toggle
  const [showSample, setShowSample] = useState(false)

  // Agent state
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [analysisData, setAnalysisData] = useState<CoordinatorResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [analysisProgress, setAnalysisProgress] = useState('')

  // Detail modal
  const [selectedStock, setSelectedStock] = useState<StockAnalysis | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)

  // History detail
  const [historyDetailOpen, setHistoryDetailOpen] = useState(false)
  const [selectedHistory, setSelectedHistory] = useState<HistoryEntry | null>(null)

  // Watchlist
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([])

  // Settings
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)

  // History
  const [history, setHistory] = useState<HistoryEntry[]>([])

  // Schedule
  const [scheduleData, setScheduleData] = useState<Schedule | null>(null)
  const [scheduleLogs, setScheduleLogs] = useState<ExecutionLog[]>([])
  const [scheduleLoading, setScheduleLoading] = useState(false)

  // ---- Load from localStorage ----
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const wl = localStorage.getItem(LS_WATCHLIST)
      if (wl) {
        const parsed = JSON.parse(wl)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setWatchlist(parsed)
        } else {
          setWatchlist(DEFAULT_WATCHLIST)
        }
      } else {
        setWatchlist(DEFAULT_WATCHLIST)
      }
    } catch {
      setWatchlist(DEFAULT_WATCHLIST)
    }

    try {
      const st = localStorage.getItem(LS_SETTINGS)
      if (st) setSettings(JSON.parse(st))
    } catch { /* use defaults */ }

    try {
      const hist = localStorage.getItem(LS_HISTORY)
      if (hist) {
        const parsed = JSON.parse(hist)
        if (Array.isArray(parsed)) setHistory(parsed)
      }
    } catch { /* use defaults */ }
  }, [])

  // ---- Persist to localStorage ----
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (watchlist.length > 0) {
      localStorage.setItem(LS_WATCHLIST, JSON.stringify(watchlist))
    }
  }, [watchlist])

  useEffect(() => {
    if (typeof window === 'undefined') return
    localStorage.setItem(LS_SETTINGS, JSON.stringify(settings))
  }, [settings])

  useEffect(() => {
    if (typeof window === 'undefined') return
    localStorage.setItem(LS_HISTORY, JSON.stringify(history))
  }, [history])

  // ---- Load schedule data ----
  const loadScheduleData = useCallback(async () => {
    setScheduleLoading(true)
    try {
      const result = await listSchedules()
      if (result.success && Array.isArray(result.schedules)) {
        const match = result.schedules.find((s) => s.id === SCHEDULE_ID)
        if (match) {
          setScheduleData(match)
        } else if (result.schedules.length > 0) {
          setScheduleData(result.schedules[0])
        }
      }
    } catch { /* ignore */ }

    try {
      const logsResult = await getScheduleLogs(SCHEDULE_ID, { limit: 5 })
      if (logsResult.success && Array.isArray(logsResult.executions)) {
        setScheduleLogs(logsResult.executions)
      }
    } catch { /* ignore */ }
    setScheduleLoading(false)
  }, [])

  useEffect(() => {
    loadScheduleData()
  }, [loadScheduleData])

  // ---- Watchlist CRUD ----
  const handleAddTicker = useCallback((ticker: string, name: string) => {
    setWatchlist(prev => {
      if (prev.some(w => w.ticker === ticker)) return prev
      const now = new Date()
      const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      return [...prev, { ticker, name, dateAdded: dateStr }]
    })
  }, [])

  const handleRemoveTicker = useCallback((ticker: string) => {
    setWatchlist(prev => prev.filter(w => w.ticker !== ticker))
  }, [])

  // ---- Settings ----
  const handleSaveSettings = useCallback((s: AppSettings) => {
    setSettings(s)
  }, [])

  // ---- Schedule Toggle ----
  const handleToggleSchedule = useCallback(async () => {
    if (!scheduleData) return
    setScheduleLoading(true)
    try {
      if (scheduleData.is_active) {
        await pauseSchedule(scheduleData.id)
      } else {
        await resumeSchedule(scheduleData.id)
      }
      // Refresh schedule list to sync UI
      await loadScheduleData()
    } catch { /* ignore */ }
    setScheduleLoading(false)
  }, [scheduleData, loadScheduleData])

  // ---- Run Analysis ----
  const handleRunAnalysis = useCallback(async () => {
    if (loading) return
    setLoading(true)
    setError(null)
    setActiveAgentId(MANAGER_AGENT_ID)

    const tickers = Array.isArray(watchlist) ? watchlist.map(w => w.ticker).join(', ') : 'AAPL, TSLA, NVDA'

    setAnalysisProgress(`Initializing analysis for ${tickers}...`)

    let message = `Analyze the following stocks: ${tickers}.`
    if (settings.emailEnabled && settings.email) {
      const now = new Date()
      const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      message += ` Send the morning briefing email to ${settings.email} with subject 'StockPulse Morning Briefing - ${dateStr}'.`
    } else {
      message += ' Do not send any email.'
    }
    message += ' Provide detailed analysis including price data, technical analysis, sentiment analysis, fundamental highlights, valuation metrics, key risks and catalysts for each stock. Return results as structured JSON with portfolio_summary and stock_analyses array.'

    setAnalysisProgress(`Sending request to AI agent... Analyzing: ${tickers}`)

    try {
      const result = await callAIAgent(message, MANAGER_AGENT_ID)
      setActiveAgentId(null)

      if (result?.success) {
        const data = extractAgentData(result)
        if (data) {
          setAnalysisData(data)
          // Save to history
          const historyEntry: HistoryEntry = {
            id: generateId(),
            timestamp: new Date().toISOString(),
            data,
          }
          setHistory(prev => [historyEntry, ...prev].slice(0, 50))
          setAnalysisProgress('')
        } else {
          setError('Could not parse analysis response. The agent may have returned an unexpected format.')
          setAnalysisProgress('')
        }
      } else {
        setError(result?.error ?? 'Analysis request failed. Please try again.')
        setAnalysisProgress('')
      }
    } catch (err) {
      setActiveAgentId(null)
      setError(err instanceof Error ? err.message : 'An unexpected error occurred')
      setAnalysisProgress('')
    }
    setLoading(false)
  }, [loading, watchlist, settings])

  // ---- Stock Detail ----
  const handleStockClick = useCallback((stock: StockAnalysis) => {
    setSelectedStock(stock)
    setDetailOpen(true)
  }, [])

  // ---- History Detail ----
  const handleHistorySelect = useCallback((entry: HistoryEntry) => {
    setSelectedHistory(entry)
    setHistoryDetailOpen(true)
  }, [])

  const handleClearHistory = useCallback(() => {
    setHistory([])
    if (typeof window !== 'undefined') {
      localStorage.removeItem(LS_HISTORY)
    }
  }, [])

  // ---- History Detail Stock Click ----
  const handleHistoryStockClick = useCallback((stock: StockAnalysis) => {
    setHistoryDetailOpen(false)
    setSelectedStock(stock)
    setDetailOpen(true)
  }, [])

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        {/* Sidebar */}
        <SidebarNav active={activeSection} onNavigate={setActiveSection} activeAgentId={activeAgentId} />

        {/* Main Content */}
        <main className="ml-60 min-h-screen">
          {/* Top Header */}
          <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-sm border-b border-border">
            <div className="px-8 py-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-medium tracking-[0.2em] uppercase">
                  {activeSection === 'dashboard' && 'Market Dashboard'}
                  {activeSection === 'watchlist' && 'Watchlist Management'}
                  {activeSection === 'history' && 'Analysis History'}
                  {activeSection === 'settings' && 'Settings'}
                </h2>
              </div>
              <div className="flex items-center gap-4">
                {/* Sample Data Toggle */}
                <div className="flex items-center gap-2">
                  <Label className="text-[10px] tracking-[0.15em] uppercase text-muted-foreground cursor-pointer" htmlFor="sample-toggle">
                    Sample Data
                  </Label>
                  <Switch
                    id="sample-toggle"
                    checked={showSample}
                    onCheckedChange={setShowSample}
                  />
                </div>
                <Separator orientation="vertical" className="h-6" />
                <Button
                  onClick={handleRunAnalysis}
                  disabled={loading}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 tracking-[0.15em] uppercase text-xs px-6"
                >
                  {loading ? (
                    <>
                      <RiRefreshLine className="w-4 h-4 mr-2 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <RiPlayCircleLine className="w-4 h-4 mr-2" />
                      Run Analysis
                    </>
                  )}
                </Button>
              </div>
            </div>
          </header>

          {/* Content Area */}
          <div className="px-8 py-8">
            {activeSection === 'dashboard' && (
              <DashboardScreen
                analysisData={analysisData}
                loading={loading}
                error={error}
                onRunAnalysis={handleRunAnalysis}
                onStockClick={handleStockClick}
                showSample={showSample}
                analysisProgress={analysisProgress}
              />
            )}

            {activeSection === 'watchlist' && (
              <WatchlistScreen
                watchlist={watchlist}
                onAdd={handleAddTicker}
                onRemove={handleRemoveTicker}
              />
            )}

            {activeSection === 'history' && (
              <HistoryScreen
                history={history}
                onSelect={handleHistorySelect}
                onClearAll={handleClearHistory}
              />
            )}

            {activeSection === 'settings' && (
              <SettingsScreen
                settings={settings}
                onSave={handleSaveSettings}
                scheduleData={scheduleData}
                scheduleLogs={scheduleLogs}
                scheduleLoading={scheduleLoading}
                onToggleSchedule={handleToggleSchedule}
                onRefreshSchedule={loadScheduleData}
              />
            )}
          </div>
        </main>

        {/* Stock Detail Modal */}
        <StockDetailModal
          stock={selectedStock}
          open={detailOpen}
          onClose={() => { setDetailOpen(false); setSelectedStock(null) }}
        />

        {/* History Detail Modal */}
        <Dialog open={historyDetailOpen} onOpenChange={(o) => { if (!o) { setHistoryDetailOpen(false); setSelectedHistory(null) } }}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden bg-card border-border">
            <DialogHeader>
              <DialogTitle className="text-lg tracking-[0.2em] uppercase font-medium">
                Analysis Report
              </DialogTitle>
              <DialogDescription className="text-xs tracking-wider text-muted-foreground">
                {selectedHistory?.timestamp ? new Date(selectedHistory.timestamp).toLocaleString() : ''}
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[65vh] pr-4">
              {selectedHistory?.data ? (
                <div className="space-y-6 pb-4">
                  {/* Summary */}
                  {selectedHistory.data.portfolio_summary && (
                    <Card className="border-border">
                      <CardContent className="p-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <span className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground block mb-1">Sentiment</span>
                            <span className={`text-sm font-medium tracking-wider ${getSentimentColor(selectedHistory.data.portfolio_summary?.overall_sentiment ?? '')}`}>
                              {selectedHistory.data.portfolio_summary?.overall_sentiment ?? 'N/A'}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground block mb-1">Stocks</span>
                            <span className="text-sm tracking-wider">{selectedHistory.data.portfolio_summary?.stocks_analyzed ?? 'N/A'}</span>
                          </div>
                        </div>
                        {selectedHistory.data.portfolio_summary?.market_themes && (
                          <div className="mt-3">
                            <span className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground block mb-1">Market Themes</span>
                            <p className="text-xs text-muted-foreground tracking-wider leading-relaxed">{selectedHistory.data.portfolio_summary.market_themes}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {/* Stock Analyses */}
                  {Array.isArray(selectedHistory.data.stock_analyses) && selectedHistory.data.stock_analyses.map((stock, idx) => (
                    <Card
                      key={stock?.ticker ?? idx}
                      className="border-border hover:border-primary/40 transition-colors cursor-pointer"
                      onClick={() => handleHistoryStockClick(stock)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div>
                              <span className="text-sm font-medium tracking-[0.15em]">{stock?.ticker ?? 'N/A'}</span>
                              <span className="text-xs text-muted-foreground ml-2 tracking-wider">{stock?.company_name ?? ''}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-sm tracking-wider">{stock?.current_price ?? '--'}</span>
                            <span className={`text-xs ${getChangeColor(stock?.daily_change ?? '') ? 'text-emerald-400' : 'text-red-400'}`}>
                              {stock?.daily_change ?? ''}
                            </span>
                            <Badge className={`text-[9px] tracking-wider border ${getRecommendationStyle(stock?.recommendation ?? '')}`}>
                              {stock?.recommendation ?? 'N/A'}
                            </Badge>
                            <RiArrowRightSLine className="w-4 h-4 text-muted-foreground" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}

                  {/* Briefing */}
                  {selectedHistory.data.briefing_summary && (
                    <Card className="border-border">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-xs tracking-[0.2em] uppercase font-medium text-muted-foreground">Briefing Summary</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {renderMarkdown(selectedHistory.data.briefing_summary)}
                      </CardContent>
                    </Card>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground tracking-wider">No data available for this entry.</p>
              )}
            </ScrollArea>
          </DialogContent>
        </Dialog>
      </div>
    </ErrorBoundary>
  )
}
