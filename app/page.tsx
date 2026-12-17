import { catalogue } from "./public-data";
import { Provider } from "./use-inventory";
export const dynamic = "force-dynamic";
import Storefront from "./storefront";
export default async function Home() {
  return (
    <Provider data={await catalogue()}>
      <Storefront />
    </Provider>
  );
}
