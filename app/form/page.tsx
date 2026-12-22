import { cookies } from "next/headers";
import NeighbourlyForm from "@/components/NeighbourlyForm";
import { CITY_COOKIE, pickCity } from "@/lib/cities";

export default function FormPage({ searchParams }: { searchParams: { city?: string } }) {
  return <NeighbourlyForm initialCity={pickCity(searchParams.city, cookies().get(CITY_COOKIE)?.value)?.id} />;
}
