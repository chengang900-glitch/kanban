import userEvent from "@testing-library/user-event";

import {
  setupPropertiesEndpoints,
  setupSdkReact18HostsEndpoint,
  setupSettingsEndpoints,
  setupUserKeyValueEndpoints,
} from "__support__/server-mocks";
import { mockSettings } from "__support__/settings";
import { createMockState } from "__support__/state";
import { renderWithProviders, screen, within } from "__support__/ui";
import { Route } from "metabase/router";
import {
  createMockSettings,
  createMockTokenFeatures,
  createMockUser,
} from "metabase-types/api/mocks";

import { EmbeddingHubLayout } from "./EmbeddingHubLayout";

jest.mock("metabase/embedding/themes/hooks", () => ({
  useEnsureDefaultEmbeddingThemes: jest.fn(),
}));

jest.mock("metabase/nav/components/AppSwitcher", () => ({
  AppSwitcher: () => null,
}));

const TABS = [
  { label: "Get started", href: "/embedding/get-started" },
  { label: "Security", href: "/embedding/security" },
  { label: "Permissions", href: "/embedding/permissions" },
];

type SetupOptions = {
  initialRoute?: string;
  isNavbarOpened?: boolean;
  licensed?: boolean;
};

function setup({
  initialRoute = "/embedding/get-started",
  isNavbarOpened = true,
  licensed = false,
}: SetupOptions = {}) {
  const tokenFeatures = createMockTokenFeatures({
    sso_jwt: licensed,
    embedding_simple: licensed,
    tenants: licensed,
    content_translation: licensed,
  });

  setupSettingsEndpoints([]);
  setupSdkReact18HostsEndpoint([]);
  setupPropertiesEndpoints(
    createMockSettings({ "token-features": tokenFeatures }),
  );
  setupUserKeyValueEndpoints({
    namespace: "embedding_hub",
    key: "isNavbarOpened",
    value: isNavbarOpened,
  });

  return renderWithProviders(
    <Route path="/embedding" element={<EmbeddingHubLayout />}>
      <Route path="get-started">
        <Route index element={<div>{"Get started body"}</div>} />
        <Route
          path="permissions"
          element={<div>{"Permissions wizard body"}</div>}
        />
      </Route>
      <Route path="security" element={<div>{"Security body"}</div>} />
    </Route>,
    {
      withRouter: true,
      initialRoute,
      storeInitialState: createMockState({
        currentUser: createMockUser({ is_superuser: true }),
        settings: mockSettings({ "token-features": tokenFeatures }),
      }),
    },
  );
}

function findNav() {
  return screen.findByRole("navigation", { name: "Embedding hub" });
}

describe("EmbeddingHubLayout", () => {
  it("renders the available tabs in order with their paths", async () => {
    setup();

    const nav = await findNav();
    const links = within(nav).getAllByRole("link");

    expect(
      links.map((link) => ({
        label: link.getAttribute("aria-label"),
        href: link.getAttribute("href"),
      })),
    ).toEqual(TABS);
  });

  it("hides unlicensed promotions and the appearance entry", async () => {
    setup();
    const nav = await findNav();
    for (const label of [
      "Authentication",
      "Tenancy",
      "Appearance",
      "Localization",
    ]) {
      expect(
        within(nav).queryByRole("link", { name: label }),
      ).not.toBeInTheDocument();
    }
    expect(within(nav).queryByTestId("upsell-gem")).not.toBeInTheDocument();
  });

  it("opens Get started from the Security tab", async () => {
    const { router } = setup({ initialRoute: "/embedding/security" });

    expect(await screen.findByText("Security body")).toBeInTheDocument();

    await userEvent.click(
      within(await findNav()).getByRole("link", { name: "Get started" }),
    );

    expect(await screen.findByText("Get started body")).toBeInTheDocument();
    expect(router?.location.pathname).toBe("/embedding/get-started");
  });

  it("retains licensed navigation while hiding appearance", async () => {
    setup({ licensed: true });
    const nav = await findNav();
    expect(
      within(nav)
        .getAllByRole("link")
        .map((link) => link.getAttribute("aria-label")),
    ).toEqual([
      "Get started",
      "Security",
      "Authentication",
      "Permissions",
      "Tenancy",
      "Localization",
    ]);
    expect(
      within(nav).queryByRole("link", { name: "Appearance" }),
    ).not.toBeInTheDocument();
  });

  it("keeps Get started current on the setup wizard sub-pages", async () => {
    setup({ initialRoute: "/embedding/get-started/permissions" });

    const nav = await findNav();

    // The wizard belongs to Get started, so the nav must not go blank there.
    expect(
      await within(nav).findByRole("link", { name: "Get started" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("does not light up Permissions on the permissions wizard", async () => {
    setup({ initialRoute: "/embedding/get-started/permissions" });

    const nav = await findNav();

    // The wizard belongs to Get started, so Permissions must not claim it.
    expect(
      await within(nav).findByRole("link", { name: "Permissions" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("keeps the width cap on the permissions wizard", async () => {
    setup({ initialRoute: "/embedding/get-started/permissions" });

    await screen.findByText("Permissions wizard body");

    expect(screen.getByTestId("embedding-hub-content-cap")).toBeInTheDocument();
  });

  describe("New embed button", () => {
    it("shows its label while the navbar is open", async () => {
      setup({ isNavbarOpened: true });

      expect(
        await screen.findByRole("button", { name: "New embed" }),
      ).toHaveTextContent("New embed");
    });

    it("collapses to the icon alone once the navbar is closed", async () => {
      setup({ isNavbarOpened: false });

      const button = await screen.findByRole("button", { name: "New embed" });

      expect(button).toHaveTextContent("");
    });
  });
});
