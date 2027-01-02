# 웹 결제 켜기

프리미엄은 앱에서만 동작합니다. 여기서 켜는 것은 웹에서 구독을 판매하는 기능입니다.

웹 결제는 꺼진 상태로 배포됩니다. 꺼져 있는 동안 프리미엄 페이지는 기능 비교와 가격, 앱에서 구독하는 방법을 보여 줍니다. 결정 배경은 [결정 0009](decisions/0009-web-premium-checkout.md)에 있습니다.

## 1. Overwolf DevRel에 문의

developers@overwolf.com 또는 담당 DevRel에게 보냅니다.

```
Subject: OIDC registration token for ApexTrace

Hi,

I'd like to add "Login with Overwolf" to the ApexTrace website so users can subscribe to Premium (Tebex) there.
App UID: ggjkcjfcaihmgmpjbmmjmibobemknppegfllpllk
Redirect URI: https://apextrace.sinizlab.com/premium/callback

1. Could you send me an initial registration token for the OIDC client?
2. Is the OIDC "sub" claim the same value as "uuid" from overwolf.profile.getCurrentUser()?
   We would send it as "userId" to https://subscriptions-api.overwolf.com/checkout/{store}/{package}.
3. Does the "subscriptions" scope include Tebex subscriptions, and what does the claim look like?

Thank you!
```

## 2. 로그인 클라이언트 등록

받은 토큰을 환경 변수로 넣고 한 번만 실행합니다. 토큰과 결과는 채팅, 이슈, 커밋에 남기지 않습니다.

```powershell
$env:OVERWOLF_REGISTRATION_TOKEN = Read-Host "Registration token"
node scripts/register-overwolf-client.mjs
```

결과는 git이 무시하는 `overwolf-client.local`에 저장됩니다. 나중에 주소를 바꿀 때 `registration_access_token`이 필요하므로 비밀번호 관리자에 옮긴 뒤 파일을 지웁니다.

## 3. 시크릿 등록

명령을 실행하면 값을 묻습니다.

```powershell
npx wrangler secret put OVERWOLF_CLIENT_ID
npx wrangler secret put OVERWOLF_CLIENT_SECRET
npx wrangler secret put SESSION_SECRET
```

`SESSION_SECRET`은 쿠키 서명에 쓰는 임의의 값입니다. `node -e "console.log(crypto.randomBytes(32).toString('base64url'))"`로 만듭니다. 바꾸면 로그인 중인 사용자가 로그아웃됩니다.

## 4. ID가 같은지 확인

결제가 꺼진 상태에서 https://apextrace.sinizlab.com/premium/login 을 열어 로그인하면 `user.id`가 표시됩니다. 앱의 개발자 도구 콘솔에서 아래를 실행해 나온 `uuid`와 비교합니다. 앱과 같은 Overwolf 계정으로 로그인해야 합니다.

```js
overwolf.profile.getCurrentUser(console.log)
```

**두 값이 다르면 결제를 켜지 않습니다.** 결제해도 앱에 프리미엄이 적용되지 않을 수 있습니다.

## 5. 결제 켜기

`wrangler.jsonc`의 `WEB_CHECKOUT`을 `"on"`으로 바꿔 배포합니다. 그다음 프리미엄 페이지에서 로그인하고 구독하기를 눌러, Tebex 결제 화면에 본인 계정과 상품이 맞게 나오는지 확인합니다. 결제를 끝까지 진행하면 실제로 청구됩니다.

문제가 생기면 `"off"`로 되돌려 배포합니다. 앱의 구독에는 영향이 없습니다.

## 6. Tebex 스토어 안내 바꾸기

두 상품 설명의 Access 부분에 아래 링크를 넣습니다. 상품을 비활성화하면 앱에서도 팔 수 없으므로 끄지 않습니다.

```
Please subscribe at https://apextrace.sinizlab.com/premium or inside the ApexTrace app, not from this page.
```
