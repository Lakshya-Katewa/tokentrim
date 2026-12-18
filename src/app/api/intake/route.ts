import {handleIntake} from "../../../server/gemini";

export const runtime = "nodejs";
export const maxDuration = 12;

export async function POST(request:Request) {
  return handleIntake(request);
}
