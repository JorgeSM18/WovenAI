/** Selected state of a button, for spreading: react-native-web ignores `accessibilityState`
 *  and React Native doesn't know `aria-pressed`. `undefined` means it isn't a toggle. */
export const toggleState = (selected: boolean | undefined) =>
  selected === undefined ? {} : { accessibilityState: { selected }, 'aria-pressed': selected };
