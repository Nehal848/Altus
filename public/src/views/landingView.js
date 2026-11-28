/**
 * CircuLCA 3D Landing Page View.
 * Implements circulca-3d shade.html with seamless app state routing:
 * hero with floating glass cards, material-flow lifecycle, bento platform features,
 * live 3D what-if scenario optimizer, interactive AI assistant, and workspace CTAs.
 */

import { METAL_PROJECTS, USER_ROLES } from '../data/metalProjects.js';

export function renderLandingView(state) {
  const { landingMetalId = 'proj-al-alpha', landingScrapPct = 40, landingCleanGrid = true } = state;
  const project = METAL_PROJECTS.find((p) => p.id === landingMetalId) || METAL_PROJECTS[0];

  return `
<div class="circulca-landing">
  <!-- ── Top Floating Glass Navbar ── -->
  <nav>
    <div class="lg" data-action="go-landing" style="cursor:pointer;" title="CircuLCA Home">
      <i></i><span>CircuLCA</span>
    </div>
    <div class="ls">
      <a href="#flow">Material flow</a>
      <a href="#spec">Platform</a>
      <a href="#opt">Optimizer</a>
      <a href="#ask">Assistant</a>
    </div>
    <button id="th" class="tg" type="button" aria-label="Toggle light or dark theme">Light</button>
    <button class="tg" type="button" data-action="admin-quick-login" title="Quick Admin Entry" style="font-weight:700;color:var(--cu);border-color:rgba(255,154,92,0.4);min-height:34px;padding:0 11px;font-size:12px;">⚡ Admin</button>
    <button class="btn g" type="button" data-action="go-login">Sign In</button>
    <button class="btn" type="button" data-action="enter-demo">Request a demo</button>
  </nav>

  <main>
    <!-- ── Hero Section with Live Glass Cards ── -->
    <section class="s" data-sec>
      <div class="w hero">
        <div>
          <div class="k">AI-driven circular LCA</div>
          <h1>See the true cost of metal. <span class="gt">Redesign the loop.</span></h1>
          <p class="lead">
            For aluminium and copper producers. Turn production data into footprints,
            a Circularity Score and what-if scenarios you can explore in 3D.
          </p>
          <div class="row">
            <button class="btn" type="button" data-action="enter-demo">Request a demo</button>
            <a class="btn g" href="#opt">Explore the optimizer</a>
            <button class="btn g" type="button" data-action="launch-with-landing-config">Launch Platform Twin</button>
          </div>
        </div>

        <div class="fl">
          <div class="gl" style="left:4%;top:4%;">
            <b>Carbon footprint</b>
            kg CO₂e per scenario
            <div class="mt o"><span style="width:72%"></span></div>
          </div>
          <div class="gl">
            <b>Circularity Score</b>
            Recycled, recovered, reused
            <div class="mt"><span style="width:64%"></span></div>
          </div>
          <div class="gl">
            <b>AI estimate</b>
            Missing water data filled in
            <div class="mt"><span style="width:80%"></span></div>
            <div style="margin-top:6px;font-size:11px;opacity:0.8;">Confidence level shown</div>
          </div>
        </div>
      </div>

      <div class="mq" aria-hidden="true">
        <div>
          <span>ReCiPe</span><i>/</i>
          <span>IPCC</span><i>/</i>
          <span>CML</span><i>/</i>
          <span>TRACI</span><i>/</i>
          <span>ISO</span><i>/</i>
          <span>GHG Protocol</span><i>/</i>
          <span>ecoinvent</span><i>/</i>
          <span>GaBi</span><i>/</i>
          <span>ReCiPe</span><i>/</i>
          <span>IPCC</span><i>/</i>
          <span>CML</span><i>/</i>
          <span>TRACI</span><i>/</i>
          <span>ISO</span><i>/</i>
          <span>GHG Protocol</span><i>/</i>
          <span>ecoinvent</span><i>/</i>
          <span>GaBi</span><i>/</i>
        </div>
      </div>
    </section>

    <!-- ── Section 1: Material Flow Lifecycle ── -->
    <section class="s" id="flow" data-sec>
      <div class="w fc" style="min-height:calc(100vh - 240px)">
        <div class="rv">
          <div class="k">Material-flow dashboard</div>
          <h2>Follow every kilo from mine to <span class="gt">second life.</span></h2>
        </div>
        <div class="flow rv">
          <div class="card tilt"><small>01</small><h3>Mining</h3><p>Ore extraction</p></div>
          <div class="card tilt"><small>02</small><h3>Processing</h3><p>Smelting and refining</p></div>
          <div class="card tilt"><small>03</small><h3>Manufacturing</h3><p>Forming and fabrication</p></div>
          <div class="card tilt"><small>04</small><h3>Use</h3><p>In-service life</p></div>
          <div class="card tilt"><small>05</small><h3>Collection</h3><p>Scrap recovery</p></div>
          <div class="card tilt"><small>06</small><h3>Recycling</h3><p>Back into processing</p></div>
        </div>
      </div>
    </section>

    <!-- ── Section 2: Platform Bento Grid ── -->
    <section class="s" id="spec" data-sec>
      <div class="w">
        <div class="rv">
          <div class="k">The platform</div>
          <h2>More than a <span class="gt">footprint calculator.</span></h2>
        </div>
        <div class="bento rv">
          <div class="card tilt wd">
            <div class="ic">AI</div>
            <h3>Gap-filling with confidence</h3>
            <p>ML models estimate missing production data and attach a confidence level to every estimate.</p>
          </div>
          <div class="card tilt">
            <div class="ic">CO₂</div>
            <h3>Core indicators</h3>
            <p>CO₂, energy, water and waste in one view, with hotspots flagged.</p>
          </div>
          <div class="card tilt">
            <div class="ic">C</div>
            <h3>Circularity Score</h3>
            <p>Recycled content, recovery, reuse potential and virgin dependence.</p>
          </div>
          <div class="card tilt wd">
            <div class="ic">?</div>
            <h3>What-If Circularity Optimizer</h3>
            <p>Test recycled content, energy source, recovery and transport. Compare impact, estimated cost, resources and circularity.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ── Section 3: What-If 3D Scenario Optimizer ── -->
    <section class="s" id="opt" data-sec>
      <div class="w two">
        <div class="card rv">
          <div class="k">What-if optimizer</div>
          <h3 style="font-size:30px;margin-bottom:16px">Scenario comparison</h3>

          <div class="live">
            <label>Recycled content <b id="rvv">${landingScrapPct}%</b></label>
            <input id="ri" type="range" min="0" max="100" value="${landingScrapPct}" aria-label="Recycled content percent" />

            <label>Renewable energy <b id="evv">${landingCleanGrid ? 85 : 30}%</b></label>
            <input id="ei" type="range" min="0" max="100" value="${landingCleanGrid ? 85 : 30}" aria-label="Renewable energy percent" />

            <div class="r3">
              <div>Impact<div class="mt o"><span id="mi"></span></div></div>
              <div>Cost<div class="mt o"><span id="mc"></span></div></div>
              <div>Circularity<div class="mt"><span id="mk"></span></div></div>
            </div>
          </div>

          <div class="sc">
            <h4>Baseline</h4>
            <div>Impact<div class="mt o"><span style="width:90%"></span></div></div>
            <div>Cost<div class="mt o"><span style="width:60%"></span></div></div>
            <div>Circularity<div class="mt"><span style="width:25%"></span></div></div>
          </div>
          <div class="sc">
            <h4>More recycled content</h4>
            <div>Impact<div class="mt o"><span style="width:62%"></span></div></div>
            <div>Cost<div class="mt o"><span style="width:55%"></span></div></div>
            <div>Circularity<div class="mt"><span style="width:60%"></span></div></div>
          </div>
          <div class="sc">
            <h4>Cleaner energy</h4>
            <div>Impact<div class="mt o"><span style="width:55%"></span></div></div>
            <div>Cost<div class="mt o"><span style="width:68%"></span></div></div>
            <div>Circularity<div class="mt"><span style="width:35%"></span></div></div>
          </div>
          <div class="sc">
            <h4>Combined pathway <em>Recommended</em></h4>
            <div>Impact<div class="mt o"><span style="width:34%"></span></div></div>
            <div>Cost<div class="mt o"><span style="width:52%"></span></div></div>
            <div>Circularity<div class="mt"><span style="width:82%"></span></div></div>
          </div>

          <p class="cap">Illustrative preview. In 3D, each tower is a scenario and its height is relative impact.</p>

          <button class="btn" type="button" data-action="launch-with-landing-config" style="margin-top:16px;width:100%;">
            Launch Scenario Simulator in App →
          </button>
        </div>

        <div class="rv">
          <h2>Try it in 3D. <span class="gt">Not on the plant.</span></h2>
          <p class="lead" style="margin-bottom:24px">
            Change one lever or several. The AI compares scenarios and recommends the most suitable one.
          </p>

          <!-- Stakeholder Persona Fast Logins -->
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.1em;color:var(--mut);">
              Or step in as any plant stakeholder:
            </div>
            <div class="row">
              ${USER_ROLES.map((r) => `
                <button
                  type="button"
                  class="tg"
                  data-action="login-as-role"
                  data-role-id="${r.id}"
                  style="text-transform:none;padding:0 18px;">
                  ${r.label} →
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ── Section 4: AI LCA Assistant ── -->
    <section class="s" id="ask" data-sec>
      <div class="w two">
        <div class="rv">
          <div class="k">AI LCA Assistant</div>
          <h2>Just ask <span class="gt">your data.</span></h2>
        </div>
        <div class="card chat rv">
          <div class="b u">Why is my carbon footprint high?</div>
          <div class="b a">The largest contributor is processing. I can show the hotspot and rank the levers that would reduce it.</div>
          <div class="b u">What happens if I use 60% recycled aluminium?</div>
          <div class="b a">I will run it against your baseline and compare impact, cost, resources and circularity side by side.</div>
          <div class="inp" style="display:flex;align-items:center;justify-content:space-between;">
            <span>Ask about your results...</span>
            <button class="btn" type="button" data-action="enter-demo" style="min-height:36px;padding:0 16px;font-size:12px;">Ask AI</button>
          </div>
        </div>
      </div>
    </section>

    <!-- ── Section 5: Four Steps to a Decision ── -->
    <section class="s" id="steps" data-sec>
      <div class="w">
        <div class="rv">
          <div class="k">How it works</div>
          <h2>Four steps to a <span class="gt">decision.</span></h2>
        </div>
        <div class="steps rv">
          <div class="card tilt">
            <div class="n">01</div>
            <h3>Collect</h3>
            <p>Material, energy, transport, processing, water, waste and end-of-life.</p>
          </div>
          <div class="card tilt">
            <div class="n">02</div>
            <h3>Estimate</h3>
            <p>AI fills the gaps and shows its confidence.</p>
          </div>
          <div class="card tilt">
            <div class="n">03</div>
            <h3>Calculate</h3>
            <p>Indicators and a Circularity Score for today’s process.</p>
          </div>
          <div class="card tilt">
            <div class="n">04</div>
            <h3>Optimize</h3>
            <p>Compare scenarios and act on the best pathway.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ── Section 6: Request a Demo & Footer ── -->
    <section class="s" id="cta" data-sec>
      <div class="w cta rv">
        <h2>Build a loop that <span class="gt">closes.</span></h2>
        <p>See circular LCA and AI-guided scenarios running on your aluminium or copper operation.</p>

        <form id="dm" class="fm" data-action="enter-demo">
          <input type="email" required placeholder="you@company.com" aria-label="Work email" />
          <button class="btn" type="submit">Request a demo</button>
        </form>
        <p id="ok" class="ok" role="status"></p>

        <div class="row" style="justify-content:center;margin-top:24px;gap:14px;">
          <button class="btn" type="button" data-action="enter-demo">Launch Free Interactive Demo →</button>
          <button class="btn g" type="button" data-action="go-login">Enterprise Sign In</button>
        </div>

        <div class="foot">
          <span>CircuLCA · ISO 14040/44</span>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:center;">
            <button type="button" class="btn g" data-action="admin-quick-login" style="min-height:32px;padding:0 14px;font-size:12px;color:var(--cu);border-color:rgba(255,154,92,0.4);">⚡ Admin Entry</button>
            <button type="button" class="btn g" data-action="go-login" style="min-height:32px;padding:0 14px;font-size:12px;">Sign In to Plant Workspace →</button>
          </div>
        </div>
      </div>
    </section>
  </main>
</div>
`;
}
