'use client';

import { useEffect, useMemo, useState } from 'react';
import { computeTeamProfiles } from '@/lib/profiles';
import { matches } from '@/data/matches';

const teamProfiles = computeTeamProfiles();
const teamNames = Array.from(
  new Set([
    ...teamProfiles.map((profile) => profile.team),
    ...matches.flatMap((match) => [match.homeTeam, match.awayTeam]),
  ]),
).sort((a, b) => a.localeCompare(b));

interface PredictionState {
  prediction: 'HOME' | 'DRAW' | 'AWAY';
  probabilities: {
    HOME: number;
    DRAW: number;
    AWAY: number;
  };
  confidence: number;
}

function formatPercentage(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

export default function Home() {
  const profileMap = useMemo(
    () => new Map(teamProfiles.map((profile) => [profile.team, profile])),
    [],
  );

  const defaultHomeTeam = teamNames[0] ?? 'Dynamo Dresden';
  const defaultAwayTeam = teamNames[1] ?? 'SSV Ulm';

  const [homeTeam, setHomeTeam] = useState(defaultHomeTeam);
  const [awayTeam, setAwayTeam] = useState(defaultAwayTeam);
  const [homePosition, setHomePosition] = useState(1);
  const [awayPosition, setAwayPosition] = useState(2);
  const [homeForm, setHomeForm] = useState(10);
  const [awayForm, setAwayForm] = useState(8);
  const [homeGoalsFor, setHomeGoalsFor] = useState(45);
  const [homeGoalsAgainst, setHomeGoalsAgainst] = useState(30);
  const [awayGoalsFor, setAwayGoalsFor] = useState(40);
  const [awayGoalsAgainst, setAwayGoalsAgainst] = useState(32);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionState | null>(null);

  useEffect(() => {
    const profile = profileMap.get(homeTeam);
    if (profile) {
      setHomePosition(Math.round(profile.averagePosition));
      setHomeForm(Math.round(profile.averageForm));
      setHomeGoalsFor(Math.round(profile.averageGoalsFor));
      setHomeGoalsAgainst(Math.round(profile.averageGoalsAgainst));
    }
  }, [homeTeam, profileMap]);

  useEffect(() => {
    const profile = profileMap.get(awayTeam);
    if (profile) {
      setAwayPosition(Math.round(profile.averagePosition));
      setAwayForm(Math.round(profile.averageForm));
      setAwayGoalsFor(Math.round(profile.averageGoalsFor));
      setAwayGoalsAgainst(Math.round(profile.averageGoalsAgainst));
    }
  }, [awayTeam, profileMap]);

  const canSubmit = useMemo(
    () =>
      homeTeam !== awayTeam &&
      [homePosition, awayPosition, homeForm, awayForm].every(
        (value) => Number.isFinite(value) && value > 0,
      ),
    [awayTeam, homeForm, homePosition, homeTeam, awayForm, awayPosition],
  );

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    setError(null);
    setLoading(true);
    setResult(null);

    try {
      const response = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          homeTeam,
          awayTeam,
          homePosition,
          awayPosition,
          homeForm,
          awayForm,
          homeGoalsFor,
          homeGoalsAgainst,
          awayGoalsFor,
          awayGoalsAgainst,
        }),
      });

      if (!response.ok) {
        throw new Error('Prediction request failed');
      }

      const data = (await response.json()) as PredictionState;
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">3. Liga Match Predictor</h1>
            <p className="text-sm text-slate-500">
              Random Forest powered predictions for Germany&apos;s third tier.
            </p>
          </div>
          <div className="rounded-lg bg-emerald-100 px-4 py-2 text-sm text-emerald-700">
            Model trained on curated 3. Liga 2023/24 data snapshots.
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-6 px-6 py-10 lg:grid-cols-[1.15fr,0.85fr]">
        <section className="space-y-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <div className="flex flex-col gap-2">
            <h2 className="text-lg font-medium">Match Setup</h2>
            <p className="text-sm text-slate-500">
              Choose the fixture and adjust the latest form and scoring trends.
              Stats default to rolling season averages.
            </p>
          </div>

          <form className="space-y-8" onSubmit={handleSubmit}>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <label className="block text-sm font-medium text-slate-700">
                  Home Team
                </label>
                <select
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  value={homeTeam}
                  onChange={(event) => setHomeTeam(event.target.value)}
                >
                  {teamNames.map((team) => (
                    <option key={`home-${team}`} value={team}>
                      {team}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <Field
                    label="Table Position"
                    value={homePosition}
                    onChange={setHomePosition}
                    min={1}
                    max={20}
                  />
                  <Field
                    label="Form (last 5 pts)"
                    value={homeForm}
                    onChange={setHomeForm}
                    min={0}
                    max={15}
                  />
                  <Field
                    label="Goals Scored"
                    value={homeGoalsFor}
                    onChange={setHomeGoalsFor}
                    min={0}
                    max={90}
                  />
                  <Field
                    label="Goals Conceded"
                    value={homeGoalsAgainst}
                    onChange={setHomeGoalsAgainst}
                    min={0}
                    max={90}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <label className="block text-sm font-medium text-slate-700">
                  Away Team
                </label>
                <select
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  value={awayTeam}
                  onChange={(event) => setAwayTeam(event.target.value)}
                >
                  {teamNames.map((team) => (
                    <option key={`away-${team}`} value={team}>
                      {team}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <Field
                    label="Table Position"
                    value={awayPosition}
                    onChange={setAwayPosition}
                    min={1}
                    max={20}
                  />
                  <Field
                    label="Form (last 5 pts)"
                    value={awayForm}
                    onChange={setAwayForm}
                    min={0}
                    max={15}
                  />
                  <Field
                    label="Goals Scored"
                    value={awayGoalsFor}
                    onChange={setAwayGoalsFor}
                    min={0}
                    max={90}
                  />
                  <Field
                    label="Goals Conceded"
                    value={awayGoalsAgainst}
                    onChange={setAwayGoalsAgainst}
                    min={0}
                    max={90}
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={!canSubmit || loading}
              className="inline-flex w-full items-center justify-center rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {loading ? 'Calculating prediction…' : 'Predict Match Outcome'}
            </button>
          </form>

          <div className="grid gap-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600 md:grid-cols-2">
            <div>
              <h3 className="font-medium text-slate-800">Feature Glossary</h3>
              <ul className="mt-2 space-y-1">
                <li>• Form points: 3 per win, 1 per draw across last 5 fixtures.</li>
                <li>• Goals stats include total season tallies up to this matchday.</li>
                <li>• Adjust values to reflect current injuries or form swings.</li>
              </ul>
            </div>
            <div>
              <h3 className="font-medium text-slate-800">Model Notes</h3>
              <ul className="mt-2 space-y-1">
                <li>• 200 tree random forest classifier.</li>
                <li>• Inputs: table position, form, and goal trends.</li>
                <li>• Outputs probability for home win, draw, away win.</li>
              </ul>
            </div>
          </div>
        </section>

        <aside className="space-y-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <div className="space-y-2">
            <h2 className="text-lg font-medium">Prediction</h2>
            <p className="text-sm text-slate-500">
              Submit the form to see the probabilities for each outcome.
            </p>
          </div>

          {result ? (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                <div className="text-xs uppercase tracking-wide text-slate-500">
                  Most Likely Result
                </div>
                <div className="mt-2 text-3xl font-semibold text-slate-900">
                  {result.prediction === 'HOME' && `${homeTeam} win`}
                  {result.prediction === 'DRAW' && 'Draw'}
                  {result.prediction === 'AWAY' && `${awayTeam} win`}
                </div>
                <div className="mt-2 text-sm text-slate-500">
                  Confidence {formatPercentage(result.confidence)}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-700">
                  Probability Breakdown
                </h3>
                <div className="space-y-2">
                  <ProbabilityBar
                    label={`${homeTeam} win`}
                    value={result.probabilities.HOME}
                    tone="emerald"
                  />
                  <ProbabilityBar
                    label="Draw"
                    value={result.probabilities.DRAW}
                    tone="amber"
                  />
                  <ProbabilityBar
                    label={`${awayTeam} win`}
                    value={result.probabilities.AWAY}
                    tone="blue"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
              Model output will appear here once you submit match details.
            </div>
          )}

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-700">
              Training Data Snapshot
            </h3>
            <ul className="space-y-2 text-sm text-slate-500">
              <li>• {matches.length} curated fixtures</li>
              <li>• Updated May 2024</li>
              <li>• Balanced coverage of top and bottom teams</li>
            </ul>
          </div>
        </aside>
      </main>
    </div>
  );
}

interface FieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}

function Field({ label, value, onChange, min, max }: FieldProps) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-slate-500">{label}</span>
      <input
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
      />
    </label>
  );
}

interface ProbabilityBarProps {
  label: string;
  value: number;
  tone: 'emerald' | 'amber' | 'blue';
}

function ProbabilityBar({ label, value, tone }: ProbabilityBarProps) {
  const width = Math.min(100, Math.max(6, Math.round(value * 100)));
  const toneClasses: Record<ProbabilityBarProps['tone'], string> = {
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    blue: 'bg-blue-500',
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>{label}</span>
        <span className="font-medium text-slate-700">
          {formatPercentage(value)}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-200">
        <div
          className={`h-full rounded-full ${toneClasses[tone]}`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}
