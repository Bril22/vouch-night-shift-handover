import { Server } from 'node:net';

it('finishes loading before the server listens, because Vercel serves only after that', async () => {
  vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  const listen = vi.spyOn(Server.prototype, 'listen').mockReturnThis();
  await import('../src/main.js');
  await vi.waitFor(() => expect(listen).toHaveBeenCalled());
  vi.restoreAllMocks();
});
