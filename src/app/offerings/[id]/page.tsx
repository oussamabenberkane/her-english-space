import { PublicShell } from "@/components/site";
import { PublishedOfferingDetail } from "@/components/public-offerings";
export default async function OfferingDetail({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <PublicShell><div className="section-wrap narrow"><PublishedOfferingDetail id={id} /></div></PublicShell>; }
