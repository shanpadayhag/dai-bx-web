import { HttpResponse } from 'msw';

const serverProblem = () => HttpResponse.json({ error: 'internal server error' }, { status: 500 });

export default serverProblem;
