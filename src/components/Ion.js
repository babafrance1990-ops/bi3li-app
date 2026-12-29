// Remplace les icônes Ionicons par leurs équivalents Lucide (même usage : <Ionicons name size color />).
// Les logos de marque (WhatsApp) restent en Ionicons : Lucide n'en a pas.
import { Ionicons as Real } from '@expo/vector-icons';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import Camera from 'lucide-react-native/icons/camera';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ChevronsUpDown from 'lucide-react-native/icons/chevrons-up-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import Circle from 'lucide-react-native/icons/circle';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CirclePlus from 'lucide-react-native/icons/circle-plus';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import House from 'lucide-react-native/icons/house';
import Images from 'lucide-react-native/icons/images';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import MapPin from 'lucide-react-native/icons/map-pin';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import MessageCircleMore from 'lucide-react-native/icons/message-circle-more';
import Pencil from 'lucide-react-native/icons/pencil';
import Phone from 'lucide-react-native/icons/phone';
import Plus from 'lucide-react-native/icons/plus';
import Search from 'lucide-react-native/icons/search';
import Square from 'lucide-react-native/icons/square';
import SquareCheck from 'lucide-react-native/icons/square-check';
import Check from 'lucide-react-native/icons/check';

const MAP = {
  add: [Plus, 2.4], 'add-circle-outline': [CirclePlus], 'arrow-back-outline': [ArrowLeft], 'call-outline': [Phone],
  'camera-outline': [Camera], 'chatbubble-outline': [MessageCircle], 'chatbubble-ellipses-outline': [MessageCircleMore],
  checkmark: [Check, 2.4], 'checkmark-circle': [CircleCheck, 2.4], 'ellipse-outline': [Circle], checkbox: [SquareCheck, 2.4], 'square-outline': [Square],
  'chevron-back': [ChevronLeft], 'chevron-forward': [ChevronRight], 'chevron-up': [ChevronUp], 'chevron-down': [ChevronDown],
  'chevron-expand-outline': [ChevronsUpDown], 'create-outline': [Pencil], 'eye-outline': [Eye], 'eye-off-outline': [EyeOff],
  'grid-outline': [LayoutGrid], 'home-outline': [House], 'images-outline': [Images], 'location-outline': [MapPin], 'search-outline': [Search],
};

export function Ionicons({ name, size = 22, color, style }) {
  const m = MAP[name];
  if (!m) return <Real name={name} size={size} color={color} style={style} />;
  const [Comp, sw = 1.9] = m;
  return <Comp size={size * 0.92} color={color} strokeWidth={sw} style={style} />;
}
