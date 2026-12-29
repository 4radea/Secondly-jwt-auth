import { getServerlessHandler } from '../dist/serverless.js';

export default async function handler(req, res) {
  const appHandler = await getServerlessHandler();
  return appHandler(req, res);
}
