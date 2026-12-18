import {createReport} from "../../../server/reports";

export async function POST(request:Request) {
  return createReport(request);
}
