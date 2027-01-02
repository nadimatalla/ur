import type { PressableStateCallbackType } from 'react-native';

/** On the web, Pressable also says whether the mouse is over it. */
export type HoverableState = PressableStateCallbackType & { hovered?: boolean };
