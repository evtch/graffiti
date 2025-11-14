import { useState } from 'react';
import { ApiPromise } from '@polkadot/api';
import WalletConnect from './components/WalletConnect';
import GraffitiWall from './components/GraffitiWall';

interface Account {
  address: string;
  meta: { name?: string; source: string };
}

function App() {
  const [api, setApi] = useState<ApiPromise | null>(null);
  const [account, setAccount] = useState<Account | null>(null);

  const handleWalletConnect = (connectedApi: ApiPromise, connectedAccount: Account) => {
    setApi(connectedApi);
    setAccount(connectedAccount);
    console.log('Wallet connected:', connectedAccount.address);
  };

  return (
    <>
      <WalletConnect onConnect={handleWalletConnect} />
      <GraffitiWall />
    </>
  );
}

export default App;
