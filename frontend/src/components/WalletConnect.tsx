import React, { useState, useEffect } from 'react';
import { web3Accounts, web3Enable, web3FromAddress } from '@polkadot/extension-dapp';
import { ApiPromise, WsProvider } from '@polkadot/api';
import { Wallet, CheckCircle, AlertCircle } from 'lucide-react';

interface Account {
  address: string;
  meta: { name?: string; source: string };
}

interface WalletConnectProps {
  onConnect: (api: ApiPromise, account: Account) => void;
}

const WalletConnect: React.FC<WalletConnectProps> = ({ onConnect }) => {
  const [api, setApi] = useState<ApiPromise | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<string>('Disconnected');

  const WESTEND_ENDPOINT = 'wss://westend-rpc.polkadot.io';

  const connectWallet = async () => {
    setIsConnecting(true);
    setConnectionStatus('Connecting...');

    try {
      const extensions = await web3Enable('Graffiti Wall');

      if (extensions.length === 0) {
        setConnectionStatus('No Polkadot.js extension found');
        setIsConnecting(false);
        return;
      }

      const allAccounts = await web3Accounts();

      if (allAccounts.length === 0) {
        setConnectionStatus('No accounts found');
        setIsConnecting(false);
        return;
      }

      setAccounts(allAccounts);

      const provider = new WsProvider(WESTEND_ENDPOINT);
      const api = await ApiPromise.create({ provider });

      await api.isReady;
      setApi(api);

      const chain = await api.rpc.system.chain();
      console.log(`Connected to ${chain}`);

      if (allAccounts.length === 1) {
        const account = allAccounts[0];
        setSelectedAccount(account);
        onConnect(api, account);
        setConnectionStatus(`Connected: ${account.meta.name || account.address.slice(0, 8)}...`);
      } else {
        setConnectionStatus('Select an account');
      }
    } catch (error) {
      console.error('Connection error:', error);
      setConnectionStatus('Connection failed');
    } finally {
      setIsConnecting(false);
    }
  };

  const selectAccount = (account: Account) => {
    setSelectedAccount(account);
    if (api) {
      onConnect(api, account);
      setConnectionStatus(`Connected: ${account.meta.name || account.address.slice(0, 8)}...`);
    }
  };

  const disconnect = () => {
    if (api) {
      api.disconnect();
    }
    setApi(null);
    setSelectedAccount(null);
    setAccounts([]);
    setConnectionStatus('Disconnected');
  };

  const formatBalance = async (address: string) => {
    if (!api) return '0';

    try {
      const { data: balance } = await api.query.system.account(address);
      const chainDecimals = api.registry.chainDecimals[0] || 12;
      const chainToken = api.registry.chainTokens[0] || 'KSM';

      const free = balance.free.toBigInt();
      const divisor = BigInt(10 ** chainDecimals);
      const wholePart = free / divisor;
      const fractionalPart = free % divisor;

      const formatted = `${wholePart}.${fractionalPart
        .toString()
        .padStart(chainDecimals, '0')
        .slice(0, 4)} ${chainToken}`;

      return formatted;
    } catch (error) {
      console.error('Error fetching balance:', error);
      return '0';
    }
  };

  const [balance, setBalance] = useState<string>('0');

  useEffect(() => {
    if (selectedAccount && api) {
      formatBalance(selectedAccount.address).then(setBalance);
    }
  }, [selectedAccount, api]);

  return (
    <div className="bg-gray-800/90 backdrop-blur-sm rounded-2xl shadow-2xl p-6 mb-6 border border-gray-700">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              {selectedAccount ? (
                <CheckCircle className="w-6 h-6 text-green-500" />
              ) : (
                <AlertCircle className="w-6 h-6 text-red-500" />
              )}
            </div>
            <div>
              <span className="text-white font-semibold text-lg">{connectionStatus}</span>
              {selectedAccount && balance && (
                <p className="text-gray-400 text-sm">Balance: {balance}</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {!selectedAccount ? (
            <button
              onClick={connectWallet}
              disabled={isConnecting}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg"
            >
              <Wallet size={20} />
              {isConnecting ? 'Connecting...' : 'Connect Wallet'}
            </button>
          ) : (
            <button
              onClick={disconnect}
              className="px-6 py-3 bg-red-600/80 text-white rounded-xl hover:bg-red-600 transition-all duration-200"
            >
              Disconnect
            </button>
          )}
        </div>
      </div>

      {accounts.length > 1 && !selectedAccount && (
        <div className="mt-6">
          <p className="text-white font-semibold mb-3">Select an account:</p>
          <div className="grid grid-cols-1 gap-3">
            {accounts.map((account) => (
              <button
                key={account.address}
                onClick={() => selectAccount(account)}
                className="p-4 bg-gray-700/50 backdrop-blur-sm text-white rounded-xl hover:bg-gray-600/50 text-left transition-all duration-200 border border-gray-600 hover:border-purple-500"
              >
                <div className="font-medium text-lg">
                  {account.meta.name || 'Unnamed Account'}
                </div>
                <div className="text-sm text-gray-400 font-mono">
                  {account.address.slice(0, 8)}...{account.address.slice(-8)}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default WalletConnect;