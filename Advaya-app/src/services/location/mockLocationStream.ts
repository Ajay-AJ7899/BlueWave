import { boatPath } from '../../data/mockData';

type Listener = (nextIndex: number) => void;

export const createMockLocationStream = (listener: Listener) => {
  let index = 0;
  const timer = setInterval(() => {
    index = (index + 1) % boatPath.length;
    listener(index);
  }, 5000);

  return () => clearInterval(timer);
};
