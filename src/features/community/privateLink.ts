const match = /^#manage=([a-f0-9]{64})$/.exec(location.hash);
let secret = match?.[1];
const path = location.pathname;
if (secret) history.replaceState(history.state, '', path + location.search);
export const linkSecret = (id: string): string | undefined =>
  path === `/community/${id}` ? secret : undefined;
export const forgetSecret = (): void => {
  secret = undefined;
};
