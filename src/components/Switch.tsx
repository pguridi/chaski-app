import { Switch as HeroSwitch, SwitchProps } from "@heroui/react";
import { isMacOS } from "../helpers/platform";

// WebKit draws an input with this attribute as the system switch; macos.css shows
// that input instead of HeroUI's drawing. React and HeroUI do not pass it through.
const markAsSwitch = (input: HTMLInputElement | null) => input?.setAttribute("switch", "");

const Switch: React.FC<SwitchProps> = (props) => (
  <HeroSwitch ref={isMacOS ? markAsSwitch : undefined} {...props} />
);

export default Switch;
