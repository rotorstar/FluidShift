import { FlowDefinitionSchema } from '@fluidshift/contracts';
import { getLocalStudioAccess, readBoundedJSON, ReviewError } from '@fluidshift/server';

export const runtime = 'nodejs';

const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };

export async function GET(request: Request) {
  try {
    const session = getLocalStudioAccess().open(request);
    return Response.json({ token: session.token }, { headers: { ...headers, 'Set-Cookie': session.cookie } });
  } catch {
    return Response.json({ error: 'Lokale Studio-Session nicht verfügbar.' }, { status: 403, headers });
  }
}

export async function POST(request: Request) {
  try {
    getLocalStudioAccess().authorize(request);
    const input = await readBoundedJSON(request, 500_000);
    const result = FlowDefinitionSchema.safeParse(input);
    if (!result.success) return Response.json({ error: result.error.message }, { status: 422, headers });
    const states = Object.keys(result.data.states).length;
    const transitions = Object.values(result.data.states).reduce((sum, state) => sum + Object.keys(state.on).length, 0);
    return Response.json(
      {
        valid: true,
        states,
        transitions,
        message: `Flow-Vertrag gültig.\n${states} Zustände · ${transitions} erlaubte Übergänge.\nDeine Eingabe bleibt in allen Formen erhalten.`,
      },
      { headers },
    );
  } catch (error) {
    return Response.json(
      { error: error instanceof ReviewError ? error.message : 'Validierungsanfrage konnte nicht verarbeitet werden.' },
      { status: error instanceof ReviewError ? error.status : 400, headers },
    );
  }
}
