import React from 'react';
import {
  Search,
  Upload,
  FolderPlus,
  Download,
  Eye,
  MoreVertical,
  File,
  FileText,
  FileImage,
  Video,
  FilePen,
  CheckCircle,
  AlertCircle,
  Settings,
  Folder,
  ChevronRight,
  X,
  Play,
  Grid,
  List,
  Cloud,
  Home,
  Trash2,
  Pencil,
  RefreshCw,
  LogOut,
  Key
} from 'lucide-react';

export const SearchIcon = Search;
export const UploadIcon = Upload;
export const FolderPlusIcon = FolderPlus;
export const DownloadIcon = Download;
export const EyeIcon = Eye;
export const MoreVerticalIcon = MoreVertical;
export const SettingsIcon = Settings;
export const FolderIcon = Folder;
export const CloseIcon = X;
export const CheckCircleIcon = CheckCircle;
export const AlertCircleIcon = AlertCircle;
export const ChevronRightIcon = ChevronRight;
export const GridIcon = Grid;
export const ListIcon = List;
export const CloudIcon = Cloud;
export const HomeIcon = Home;
export const TrashIcon = Trash2;
export const EditIcon = Pencil;
export const RefreshCwIcon = RefreshCw;
export const LogOutIcon = LogOut;
export const KeyIcon = Key;

interface FileIconProps {
  type?: 'generic' | 'text' | 'image' | 'video' | 'pdf';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const FileIcon: React.FC<FileIconProps> = ({ type = 'generic', size = 'md', className }) => {
  const sizeMap = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8',
    xl: 'h-12 w-12',
  };
  
  let Icon;
  
  switch (type) {
    case 'text':
      Icon = FileText;
      break;
    case 'image':
      Icon = FileImage;
      break;
    case 'video':
      Icon = Video;
      break;
    case 'pdf':
      Icon = FilePen;
      break;
    default:
      Icon = File;
  }
  
  return <Icon className={`${sizeMap[size]} ${className || 'text-neutral-400'}`} />;
};

export const PlayIcon = (props: React.ComponentProps<typeof Play>) => {
  return <Play {...props} />;
};
