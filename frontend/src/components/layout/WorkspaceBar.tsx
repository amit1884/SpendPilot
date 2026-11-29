import { Sheet, SheetContent, SheetTitle } from "../ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Building2, LogIn, Save, UserPlus, X } from "lucide-react";
import { useAppStore } from "../../store/useAppStore";
import { workspaceApi } from "../../lib/workspaceApi";
import type { Member, Scenario, Session, Workspace } from "../../lib/workspaceApi";

const sessionKey = "spendpilot-session";
const workspaceKey = "spendpilot-workspace";
const inviteFromUrl = () => new URLSearchParams(location.hash.slice(1)).get("invite") ?? "";

function storedSession(): Session | null {
  try { return JSON.parse(sessionStorage.getItem(sessionKey) ?? "null"); }
  catch { return null; }
}

export function WorkspaceBar() {
  const [session, setSession] = useState<Session | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [active, setActive] = useState<Workspace | null>(null);
  const [invite, setInvite] = useState(inviteFromUrl);
  const [panel, setPanel] = useState<"account" | "new" | "members" | null>(invite ? "account" : null);
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [inviteUrl, setInviteUrl] = useState("");
  const imported = useAppStore(state => state.imported);
  const openWorkspace = useAppStore(state => state.openWorkspace);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try { await action(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Please try again."); }
    finally { setBusy(false); }
  }

  async function switchTo(account: Session, next: Workspace) {
    const scenario = await workspaceApi<Scenario | null>(`/workspaces/${next.id}/scenario`, account.token);
    openWorkspace(account.token, next.id, scenario, account.demo);
    setActive(next);
    sessionStorage.setItem(workspaceKey, next.id);
    if (!scenario) setNotice("New workspace. Upload your CSV, then choose Save scenario.");
  }

  async function restore(account: Session) {
    const list = await workspaceApi<Workspace[]>("/workspaces", account.token);
    setSession(account);
    setWorkspaces(list);
    sessionStorage.setItem(sessionKey, JSON.stringify(account));
    const previous = list.find(item => item.id === sessionStorage.getItem(workspaceKey)) ?? list[0];
    if (previous && !invite) await switchTo(account, previous);
    setPanel(invite ? null : list.length ? null : "new");
  }

  useEffect(() => {
    const account = storedSession();
    if (account) void run(async () => {
      try { await restore(account); }
      catch { sessionStorage.removeItem(sessionKey); setSession(null); setError("Could not restore your session. Sign in again."); }
    });
  }, []);

  useEffect(() => {
    const update = () => setInvite(inviteFromUrl());
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);

  function form(event: FormEvent<HTMLFormElement>, submit: (data: FormData) => Promise<void>) {
    event.preventDefault();
    if (!busy) {
      const data = new FormData(event.currentTarget);
      void run(() => submit(data));
    }
  }

  async function accept() {
    if (!session || session.demo) return;
    const { workspaceId } = await workspaceApi<{ workspaceId: string }>("/invites/accept", session.token, "POST", { token: invite });
    setInvite("");
    history.replaceState(null, "", location.pathname + location.search);
    const list = await workspaceApi<Workspace[]>("/workspaces", session.token);
    setWorkspaces(list);
    const next = list.find(item => item.id === workspaceId);
    if (next) await switchTo(session, next);
    setNotice("You joined the workspace.");
  }

  return <>
    <div className="workspace-bar">
      {session ? <>
        <Select value={active?.id ?? ""} disabled={busy || !workspaces.length} onValueChange={id => {
          const next = workspaces.find(item => item.id === id);
          if (next) void run(() => switchTo(session, next));
        }}>
          <SelectTrigger className="workspace-select themed-select" aria-label="Workspace">
            <span className="select-icon"><Building2 size={15} aria-hidden="true" /></span>
            <SelectValue placeholder="Select workspace" />
          </SelectTrigger>
          <SelectContent className="themed-select-menu" position="popper" align="start">
            {workspaces.map(item => <SelectItem className="themed-select-item" value={item.id} key={item.id}>{item.name}</SelectItem>)}
          </SelectContent>
        </Select>
        {!session.demo && <Button variant="outline" className="action" disabled={busy} onClick={() => { setError(""); setPanel("new"); }}>New workspace</Button>}
        {active && !session.demo && <>
          <Button variant="outline" className="action" disabled={busy || !imported} onClick={() => void run(async () => {
            const { brand, liveSpend, imported } = useAppStore.getState();
            const scenario = { brand, liveSpendMap: liveSpend, imported };
            await workspaceApi(`/workspaces/${active.id}/scenario`, session.token, "PUT", scenario);
            useAppStore.setState({ savedScenario: scenario });
            setNotice(`Scenario saved to ${active.name}.`);
          })}><Save size={14} /> Save scenario</Button>
          <Button variant="outline" className="action" disabled={busy} onClick={() => void run(async () => {
            setMembers(await workspaceApi<Member[]>(`/workspaces/${active.id}/members`, session.token));
            setInviteUrl("");
            setPanel("members");
          })}><UserPlus size={14} /> Members</Button>
        </>}
        <span className="workspace-account">{session.demo ? "Demo account" : session.email}</span>
        <Button variant="outline" className="action" disabled={busy} onClick={() => void run(async () => {
          try { await workspaceApi("/auth/logout", session.token, "POST"); }
          finally {
            sessionStorage.removeItem(sessionKey);
            sessionStorage.removeItem(workspaceKey);
            openWorkspace();
            setSession(null);
            setWorkspaces([]);
            setActive(null);
          }
        })}>Sign out</Button>
      </> : <>
        {!invite && <div className="demo-account-actions" aria-label="Demo accounts">
          {([["auraskin", "AuraSkin India"], ["voltkicks", "VoltKicks India"]] as const).map(([id, name]) =>
            <Button variant="outline" className="action" key={id} disabled={busy} onClick={() => void run(async () => {
              await restore(await workspaceApi<Session>(`/auth/demo/${id}`, undefined, "POST"));
            })}>Try {name}</Button>
          )}
        </div>}
        <span className="workspace-account">Guest</span>
        <Button variant="outline" className="action" disabled={busy} onClick={() => { setError(""); setPanel("account"); }}><LogIn size={14} /> Sign in / Sign up</Button>
      </>}
    </div>
    {invite && <div className="notice" role="status">
      <span>Workspace invitation{session ? ` for the account signed in as ${session.email}` : ". Sign in or sign up with the invited email."}</span>
      {session?.demo ? <span>Sign out of the demo to accept.</span> :
        <Button variant="outline" className="action" disabled={busy} onClick={() => session ? void run(accept) : setPanel("account")}>{session ? "Accept invitation" : "Sign in"}</Button>}
    </div>}
    {notice && <div className="notice" role="status">{notice}</div>}
    {!panel && error && <div className="notice" role="alert">{error}</div>}
    <Sheet open={!!panel} onOpenChange={open => { if (!open && !busy) setPanel(null); }}>
      <SheetContent className="drawer" showCloseButton={false} aria-describedby={undefined}>
      <div className="drawer-content workspace-dialog">
        <div className="drawer-heading">
          <SheetTitle>{panel === "account" ? signup ? "Create account" : "Sign in" : panel === "new" ? "New workspace" : "Workspace members"}</SheetTitle>
          <Button variant="outline" className="action" disabled={busy} onClick={() => setPanel(null)} aria-label="Close workspace panel"><X size={19} /></Button>
        </div>
        {error && <p role="alert">{error}</p>}
        {panel === "account" && <form onSubmit={event => form(event, async data => {
          const account = await workspaceApi<Session>(signup ? "/auth/signup" : "/auth/login", undefined, "POST", {
            email: data.get("email"), password: data.get("password"),
          });
          await restore(account);
        })}>
          <label>Email<Input type="email" name="email" autoComplete="email" required maxLength={254} /></label>
          <label>Password<Input type="password" name="password" autoComplete={signup ? "new-password" : "current-password"} required minLength={10} maxLength={128} /></label>
          {signup && <p className="muted">Use at least 10 characters.</p>}
          <Button type="submit" className="action" disabled={busy}>{signup ? "Sign up" : "Sign in"}</Button>
          <Button type="button" variant="link" className="text-action" disabled={busy} onClick={() => { setSignup(!signup); setError(""); }}>
            {signup ? "Already have an account? Sign in" : "New to SpendPilot? Sign up"}
          </Button>
        </form>}
        {panel === "new" && session && <form onSubmit={event => form(event, async data => {
          const created = await workspaceApi<Workspace>("/workspaces", session.token, "POST", { name: data.get("name") });
          setWorkspaces(list => [...list, created]);
          await switchTo(session, created);
          setPanel(null);
        })}>
          <label>Workspace name<Input name="name" required maxLength={80} /></label>
          <Button variant="outline" className="action" disabled={busy}>Create workspace</Button>
        </form>}
        {panel === "members" && session && active && <>
          <ul className="workspace-members">{members.map(member => <li key={member.email}><span>{member.email}</span><strong>{member.role}</strong></li>)}</ul>
          {active.role === "owner" && <form onSubmit={event => form(event, async data => {
            const { token } = await workspaceApi<{ token: string }>(`/workspaces/${active.id}/invites`, session.token, "POST", { email: data.get("email") });
            setInviteUrl(`${location.origin}${location.pathname}#invite=${encodeURIComponent(token)}`);
          })}>
            <label>Invite by email<Input type="email" name="email" required maxLength={254} /></label>
            <Button variant="outline" className="action" disabled={busy}>Create invite link</Button>
          </form>}
          {inviteUrl && <div className="workspace-invite">
            <label>Single-use link<Input readOnly value={inviteUrl} onFocus={event => event.currentTarget.select()} /></label>
            <p className="muted">Share with the invited person. Expires in seven days.</p>
            <Button variant="outline" className="action" onClick={() => void run(async () => {
              await navigator.clipboard.writeText(inviteUrl);
              setNotice("Invite link copied.");
            })}>Copy invite link</Button>
            {notice && <p role="status">{notice}</p>}
          </div>}
        </>}
      </div>
      </SheetContent>
    </Sheet>
  </>;
}
