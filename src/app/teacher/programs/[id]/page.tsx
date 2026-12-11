import { ProgramEditor } from "@/components/program-editor";
export default async function EditProgram({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <ProgramEditor id={id} />; }
