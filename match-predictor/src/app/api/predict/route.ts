import { NextResponse } from 'next/server';
import { predictMatch } from '@/lib/model';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const requiredFields = [
      'homeTeam',
      'awayTeam',
      'homePosition',
      'awayPosition',
      'homeForm',
      'awayForm',
      'homeGoalsFor',
      'homeGoalsAgainst',
      'awayGoalsFor',
      'awayGoalsAgainst',
    ];

    for (const field of requiredFields) {
      if (!(field in body)) {
        return NextResponse.json(
          { error: `Missing field: ${field}` },
          { status: 400 },
        );
      }
    }

    const result = predictMatch({
      homeTeam: String(body.homeTeam),
      awayTeam: String(body.awayTeam),
      homePosition: Number(body.homePosition),
      awayPosition: Number(body.awayPosition),
      homeForm: Number(body.homeForm),
      awayForm: Number(body.awayForm),
      homeGoalsFor: Number(body.homeGoalsFor),
      homeGoalsAgainst: Number(body.homeGoalsAgainst),
      awayGoalsFor: Number(body.awayGoalsFor),
      awayGoalsAgainst: Number(body.awayGoalsAgainst),
    });

    const confidence = Math.max(
      result.probabilities.HOME,
      result.probabilities.DRAW,
      result.probabilities.AWAY,
    );

    return NextResponse.json({
      prediction: result.predictedLabel,
      probabilities: result.probabilities,
      confidence,
    });
  } catch (error) {
    console.error('Prediction error', error);
    return NextResponse.json(
      { error: 'Prediction failed. Please try again.' },
      { status: 500 },
    );
  }
}
