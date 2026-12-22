import { locale, serverText, t } from '../../i18n';
import { useEffect, useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cell, CartesianGrid, Line, LineChart, Pie, PieChart, XAxis, YAxis } from 'recharts';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartStyle,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import { useAuth } from '../../context/AuthContext';
import * as adminApi from '../../services/adminApi';
import type { AdminStatsDto, StatsRange } from '../../types/api';
import { EmptyState, PageHeader, Section, StatusMessage } from '../../components/admin/AdminUi';
import { errorText, numberFormat, plural } from '../../components/admin/adminFormat';

const GROUPED_SLICES = new Set(['paths-other', 'paths-unassigned']);

const ranges: StatsRange[] = [7, 30, 90];

const series = [
  { light: '#2a78d6', dark: '#3987e5' },
  { light: '#eb6834', dark: '#d95926' },
  { light: '#1baf7a', dark: '#199e70' },
  { light: '#eda100', dark: '#c98500' },
  { light: '#e87ba4', dark: '#d55181' },
  { light: '#008300', dark: '#008300' },
];

const timelineConfig = {
  registrations: { label: t('Rejestracje'), theme: series[0] },
  solves: { label: t('Rozwiązania'), theme: series[1] },
} satisfies ChartConfig;

const fixedSliceSlots: Record<string, number> = { 'paths-other': 3, 'paths-unassigned': 4 };

function sliceSlots(keys: string[]) {
  let nextPathSlot = 0;
  return keys.map((key) => fixedSliceSlots[key] ?? nextPathSlot++);
}

const shortDate = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
const compactDateTime = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const longDate = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'long' });

const parseDay = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
};

function StatTile({ label, value, detail, className }: { label: string; value: number; detail: string; className?: string }) {
  return (
    <div className={cn('h-full rounded-xl border bg-card px-5 py-4', className)}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-[Poppins] text-3xl font-semibold tracking-tight text-foreground tabular-nums">{numberFormat.format(value)}</p>
      <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}

function TilesSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" role="status" aria-label={t('Ładowanie statystyk')}>
      {[0, 1, 2, 3].map((key) => <Skeleton key={key} className="h-28 rounded-xl" />)}
    </div>
  );
}

export default function DashboardPage() {
  const sourcesChartId = `sources-${useId().replace(/:/g, '')}`;
  const { sessionKey } = useAuth();
  const [range, setRange] = useState<StatsRange>(30);
  const [stats, setStats] = useState<AdminStatsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionKey) return;
    let active = true;
    setLoading(true);
    adminApi.getStats(range, sessionKey)
      .then((data) => {
        if (!active) return;
        setStats(data ?? null);
        setError(null);
      })
      .catch((err: unknown) => {
        if (active) setError(errorText(err, t('Nie udało się pobrać statystyk.')));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range, sessionKey]);

  const periodTotals = useMemo(() => {
    const timeline = stats?.timeline ?? [];
    return {
      registrations: timeline.reduce((sum, day) => sum + day.registrations, 0),
      solves: timeline.reduce((sum, day) => sum + day.solves, 0),
    };
  }, [stats]);

  const slices = useMemo(() => {
    const source = stats?.solvesBySource ?? [];
    const slots = sliceSlots(source.map((slice) => slice.key));
    const total = source.reduce((sum, slice) => sum + slice.count, 0);
    return source.map((slice, index) => ({
      ...slice,
      label: GROUPED_SLICES.has(slice.key) ? serverText(slice.label) : slice.label,
      slot: slots[index],
      share: total ? slice.count / total : 0,
    }));
  }, [stats]);

  const pieConfig = useMemo(
    () => Object.fromEntries(slices.map((slice) => [slice.key, { label: slice.label, theme: series[slice.slot] }])) satisfies ChartConfig,
    [slices],
  );

  const displayedRange = stats?.rangeDays ?? range;
  const rangeLabel = `${displayedRange} ${plural(displayedRange, [t('dzień'), t('dni'), t('dni')])}`;

  return (
    <>
      <PageHeader title={t('Pulpit')} description={t('Stan platformy w liczbach. Dane odświeżają się przy każdym wejściu.')} />
      {error && <div className="mb-4"><StatusMessage kind="error">{error}</StatusMessage></div>}

      {!stats ? (
        loading ? <TilesSkeleton /> : null
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile label={t('Użytkownicy')} value={stats.totals.users} detail={t('+{registrations} w ostatnich {rangeLabel}', { registrations: numberFormat.format(periodTotals.registrations), rangeLabel })} />
            <StatTile label={t('Rozwiązania')} value={stats.totals.solves} detail={t('+{solves} w ostatnich {rangeLabel}', { solves: numberFormat.format(periodTotals.solves), rangeLabel })} />
            <StatTile label={t('Aktywni w tym tygodniu')} value={stats.totals.activeThisWeek} detail={t('Gracze z czasem nauki w bieżącym tygodniu')} />
            <Link to="/admin/bug-reports" className="group block h-full rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
              <StatTile
                className="transition-colors group-hover:border-primary/50 group-hover:bg-accent/40"
                label={t('Zgłoszenia błędów')}
                value={stats.totals.openBugReports}
                detail={stats.totals.openBugReports > 0 ? t('Czekają na sprawdzenie. Otwórz listę') : t('Nic nie czeka na sprawdzenie')}
              />
            </Link>
          </div>

          <Section
            title={t('Rejestracje i rozwiązania')}
            description={t('Dziennie, ostatnie {rangeLabel}', { rangeLabel })}
            actions={
              <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                value={String(range)}
                onValueChange={(value) => value && setRange(Number(value) as StatsRange)}
                aria-label={t('Zakres wykresu')}
              >
                {ranges.map((option) => (
                  <ToggleGroupItem key={option} value={String(option)} aria-label={t('Ostatnie {option} dni', { option })} className="px-3 tabular-nums">
                    {t('{option} dni', { option })}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            }
          >
            <div aria-busy={loading} className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              <ChartContainer config={timelineConfig} className="aspect-auto h-72 w-full" aria-hidden="true">
                <LineChart data={stats.timeline} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    minTickGap={24}
                    tickFormatter={(value: string) => shortDate.format(parseDay(value))}
                  />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} padding={{ top: 16 }} />
                  <ChartTooltip
                    cursor={{ strokeDasharray: '4 4' }}
                    content={<ChartTooltipContent labelFormatter={(value) => longDate.format(parseDay(String(value)))} />}
                  />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Line dataKey="registrations" type="linear" stroke="var(--color-registrations)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                  <Line dataKey="solves" type="linear" stroke="var(--color-solves)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                </LineChart>
              </ChartContainer>
              <div className="sr-only">
              <table>
                <caption>{t('Rejestracje i rozwiązania dziennie, ostatnie {rangeLabel}', { rangeLabel })}</caption>
                <thead><tr><th>{t('Dzień')}</th><th>{t('Rejestracje')}</th><th>{t('Rozwiązania')}</th></tr></thead>
                <tbody>
                  {stats.timeline.map((day) => (
                    <tr key={day.date}><td>{day.date}</td><td>{day.registrations}</td><td>{day.solves}</td></tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          </Section>

          <div className="grid gap-6 xl:grid-cols-2">
            <Section title={t('Rozwiązania według źródła')} description={t('Wszystkie rozwiązania według ścieżek')}>
              {slices.length === 0 ? (
                <EmptyState title={t('Brak rozwiązań')} description={t('Wykres pojawi się po pierwszym rozwiązanym pokoju.')} />
              ) : (
                <div data-chart={sourcesChartId} className="grid items-center gap-6 sm:grid-cols-[10rem_minmax(0,1fr)]">
                  <ChartStyle id={sourcesChartId} config={pieConfig} />
                  <ChartContainer config={pieConfig} className="mx-auto aspect-square w-40" aria-hidden="true">
                    <PieChart>
                      <ChartTooltip content={<ChartTooltipContent nameKey="key" hideLabel />} />
                      <Pie data={slices} dataKey="count" nameKey="key" innerRadius="58%" outerRadius="100%" stroke="var(--card)" strokeWidth={2} paddingAngle={slices.length > 1 ? 1 : 0}>
                        {slices.map((slice) => <Cell key={slice.key} fill={`var(--color-${slice.key})`} />)}
                      </Pie>
                    </PieChart>
                  </ChartContainer>
                  <ul className="space-y-2" aria-label={t('Rozwiązania według źródła')}>
                    {slices.map((slice) => (
                      <li key={slice.key} className="flex items-center gap-2 text-sm">
                        <span aria-hidden="true" className="size-2.5 shrink-0 rounded-sm" style={{ background: `var(--color-${slice.key})` }} data-slice={slice.key} />
                        <span className="min-w-0 flex-1 truncate text-foreground" title={slice.label}>{slice.label}</span>
                        <span className="tabular-nums text-foreground">{numberFormat.format(slice.count)}</span>
                        <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">{Math.round(slice.share * 100)}%</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Section>

            <Section title={t('Ostatnie rozwiązania')} description={t('Najnowsze ukończone pokoje')} flush>
              {stats.recentSolves.length === 0 ? (
                <div className="p-5"><EmptyState title={t('Brak rozwiązań')} /></div>
              ) : (
                <div className="overflow-hidden rounded-b-xl">
                  <Table className="table-fixed">
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[30%] pl-5">{t('Gracz')}</TableHead>
                        <TableHead>{t('Pokój')}</TableHead>
                        <TableHead className="w-32 pr-5 text-right">{t('Kiedy')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {stats.recentSolves.map((solve, index) => (
                        <TableRow key={`${solve.username}-${solve.roomId}-${index}`}>
                          <TableCell className="truncate pl-5 font-medium">{solve.username}</TableCell>
                          <TableCell className="truncate">
                            <span className="block truncate" title={solve.roomTitle}>{solve.roomTitle}</span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {solve.pathTitle ?? t('Poza ścieżką')}
                            </span>
                          </TableCell>
                          <TableCell className="pr-5 text-right text-muted-foreground tabular-nums">
                            {compactDateTime.format(new Date(solve.solvedAt))}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </Section>
          </div>
        </div>
      )}
    </>
  );
}
