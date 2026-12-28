import { createContext, useContext } from 'react';

/** 화면 키보드가 올라와 있는 동안 입력 중인 패널 이름(data-keyboard-inputs). 접혀 있으면 undefined. Stage(App.tsx)가 넣는다 */
export const KeyboardPanelContext = createContext<string | undefined>(undefined);

export const useKeyboardPanel = () => useContext(KeyboardPanelContext);
