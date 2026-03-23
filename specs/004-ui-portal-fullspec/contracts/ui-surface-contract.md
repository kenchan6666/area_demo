# UI Surface Contract - 004 UI Portal Fullspec

## Contract Scope
This contract defines externally observable frontend behavior for role access, route visibility, risk/evidence cues, localization boundaries, and session/security interactions for prototype validation.

## 1. Route Access Contract

### Role Access Matrix (minimum)
| Route | Owner | Contractor | CS/Lawyer | Admin |
|---|---|---|---|---|
| /dashboard | visible | visible | visible | visible |
| /budget | visible | read_only or hidden by scope | visible by case scope | visible |
| /progress | visible | visible | visible by case scope | visible |
| /floor-plan | visible | visible if assigned | hidden unless case-bound | visible |
| /contractor/profile | hidden | visible (self + assigned context) | visible by case scope | visible |
| /admin/governance | hidden | hidden | hidden | visible |

### Access Result Semantics
- `visible`: normal navigation and interactions enabled.
- `read_only`: page visible but mutating controls disabled.
- `hidden`: route not shown in navigation; direct URL denied.
- `forbidden`: direct access returns unified 403 page with reason and return action.

## 2. Action Authorization Contract

### Required deterministic outcomes
- Red-risk contractor:
  - `create_quote`: hidden
  - `accept_quote`: hidden
- Pending verification contractor:
  - business-critical action buttons: disabled with verification guidance.
- Locked budget state:
  - budget line edits: read_only
  - extra-work requires owner confirmation workflow entry.

## 3. Risk Visualization Contract
- Budget variance > 20%: critical red warning with persistent banner/tag.
- Delay thresholds:
  - warning threshold: orange status at configured delay boundary.
  - critical threshold: red status at configured severe delay boundary.
- Threshold-edge values must resolve deterministically without flicker.

## 4. Evidence Integrity Contract
- Tamper-proof marker appears on contract, progress evidence, and chat-record surfaces.
- Marker interaction must reveal:
  - integrity hash
  - authoritative timestamp
  - admissibility state
- Protected records cannot expose edit/delete controls once sealed.
- Evidence and security-relevant audit records must remain retrievable/exportable during 7-year retention window.

## 5. Localization Contract
- Default locale: zh-HK.
- Legal/contract/evidence/risk-warning copy locale: zh-HK only.
- en and zh-CN can be enabled only for configured non-legal/supporting UI contexts.
- Locale switching must not override mandatory zh-HK legal copy.

## 6. Session Security Contract
- Idle timeout: 30 minutes.
- On timeout:
  - current protected session becomes invalid.
  - protected actions blocked.
  - re-authentication required before continuation.

## 7. Performance and Availability Acceptance Contract
- p95 initial dashboard load on 4G mobile <= 3.0 seconds for authenticated owner and contractor entry points.
- Monthly availability target for user-facing dashboard/core workflows >= 99.5%.

## 8. Prototype Review Inputs/Outputs
### Inputs
- Role persona (owner/contractor/cs_lawyer/admin)
- Scope context (project/organization/regional/platform)
- Risk states (normal/warning/critical)
- Viewport mode (mobile/tablet/desktop)

### Outputs
- Deterministic route/menu visibility
- Deterministic action state (enabled/disabled/hidden/read_only)
- Correct risk and evidence indicators
- Correct locale behavior for legal vs non-legal copy
- Correct timeout behavior for protected actions
