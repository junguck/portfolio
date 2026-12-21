import type { Project } from "../data"
import ErpCover from "./covers/ErpCover"
import SerreCover from "./covers/SerreCover"
import RagCover from "./covers/RagCover"
import FrameArtCover from "./covers/FrameArtCover"
import TerminalCover from "./covers/TerminalCover"
import ImGuiCover from "./covers/ImGuiCover"
import LembaCover from "./covers/LembaCover"

type Props = Pick<Project, "variant" | "title" | "accent">

export default function ProjectCover({ variant }: Props) {
  switch (variant) {
    case "serre":
      return <SerreCover />
    case "rag":
      return <RagCover />
    case "frameart":
      return <FrameArtCover />
    case "projetm":
      return <TerminalCover />
    case "raycast":
      return <ImGuiCover project="raycast" />
    case "sdlui":
      return <ImGuiCover project="sdlui" />
    case "lemba":
      return <LembaCover />
    default:
      return <ErpCover />
  }
}
