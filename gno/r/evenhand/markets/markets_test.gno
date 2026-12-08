package markets

import (
	"chain"
	"chain/banker"
	"chain/runtime"
	"strings"
	"testing"
	"time"

	"gno.land/p/evenhand/shares"
	"gno.land/p/nt/testutils/v0"
	"gno.land/p/nt/uassert/v0"
	"gno.land/r/evenhand/court"
	"gno.land/r/sys/users"
)

func setPayment(amount int64) {
	if amount > 0 {
		coins := chain.Coins{{"ugnot", amount}}
		testing.IssueCoins(chain.PackageAddress(packagePath), coins)
		testing.SetOriginSend(coins)
	} else {
		testing.SetOriginSend(nil)
	}
}

func TestFactSettlementAndRedeem(cur realm, t *testing.T) {
	creator := testutils.TestAddress("creator")
	trader := testutils.TestAddress("trader")
	closeAt := time.Now().Unix() + 300
	target := runtime.ChainHeight() + 2

	testing.SetRealm(testing.NewUserRealm(creator))
	setPayment(2_000_000 + ObserverReward)
	id := CreateFactMarket(cross(cur), "[DEMO] Reach target?", "Require an observed block height.", FactHeightAtLeast, "", target, closeAt, 6300)
	if Probability(id) != 6300 {
		t.Fatal("unexpected initial price")
	}
	rulesHash := get(id).rulesHash
	testing.SetRealm(testing.NewUserRealm(trader))
	setPayment(150_000)
	amount := Buy(cross(cur), id, shares.Yes, 1)
	testing.SetRealm(testing.NewUserRealm(trader))
	setPayment(0)
	net := Sell(cross(cur), id, shares.Yes, amount/2, 1)
	if net <= 0 || get(id).rulesHash != rulesHash {
		t.Fatal("sale returned no collateral or changed the market terms")
	}
	testing.SkipHeights(2)
	testing.SetRealm(testing.NewUserRealm(trader))
	setPayment(0)
	Observe(cross(cur), id)
	before := banker.NewReadonlyBanker().GetCoin(trader, "ugnot")
	payout := Redeem(cross(cur), id)
	after := banker.NewReadonlyBanker().GetCoin(trader, "ugnot")
	if payout != amount-amount/2 || after-before != payout || Redeem(cross(cur), id) != 0 {
		t.Fatal("incorrect or repeat payout")
	}
	if !strings.Contains(Render("m/"+key(id)), "Outcome YES") || !strings.Contains(MarketJSON(id), rulesHash) {
		t.Fatal("render or JSON did not publish settlement terms")
	}
	testing.SetRealm(testing.NewUserRealm(creator))
	setPayment(0)
	Redeem(cross(cur), id)
	WithdrawLP(cross(cur), id)
	if balance := banker.NewReadonlyBanker().GetCoin(chain.PackageAddress(packagePath), "ugnot"); balance != 0 {
		t.Fatalf("after settling all balances and fees, realm retained %d", balance)
	}
}

func TestMissedObservationSettlesNo(cur realm, t *testing.T) {
	creator := testutils.TestAddress("creator")
	funding := int64(2_000_000)
	closeAt := time.Now().Unix() + 60
	testing.SetRealm(testing.NewUserRealm(creator))
	setPayment(funding + ObserverReward)
	id := CreateFactMarket(cross(cur), "[DEMO] Reach target?", "Only observations before close count.", FactHeightAtLeast, "", runtime.ChainHeight()+1, closeAt, 5000)
	testing.SkipHeights(13)
	testing.SetRealm(testing.NewUserRealm(creator))
	setPayment(0)
	FinalizeFact(cross(cur), id)
	if get(id).result != shares.ResNo || Redeem(cross(cur), id) != funding ||
		banker.NewReadonlyBanker().GetCoin(creator, "ugnot") != funding+ObserverReward {
		t.Fatal("missed observation did not settle NO or return unused reward")
	}
}

func TestBackstopRedemption(cur realm, t *testing.T) {
	creator := testutils.TestAddress("creator")
	trader := testutils.TestAddress("trader")
	funding := int64(2_000_000)
	closeAt := time.Now().Unix() + 60
	testing.SetRealm(testing.NewUserRealm(creator))
	setPayment(funding)
	id := CreateJuryMarket(cross(cur), "Will the entry ship?", "Use the signed release report.", closeAt, 5000, 60, 60, 60, 60, 2, 100_000)
	testing.SetRealm(testing.NewUserRealm(trader))
	setPayment(100_000)
	fill := Buy(cross(cur), id, shares.Yes, 1)
	testing.SkipHeights((60 + 240 + 86_400) / 5)
	testing.SetRealm(testing.NewUserRealm(trader))
	setPayment(0)
	ForceInvalid(cross(cur), id)
	if get(id).result != shares.ResInvalid || Redeem(cross(cur), id) != fill/2 {
		t.Fatal("backstop did not unlock INVALID redemption")
	}
}

func TestRejectsTradingAtClose(cur realm, t *testing.T) {
	creator := testutils.TestAddress("creator")
	closeAt := time.Now().Unix() + 60
	testing.SetRealm(testing.NewUserRealm(creator))
	setPayment(2_000_000 + ObserverReward)
	id := CreateFactMarket(cross(cur), "Reach target?", "Must be observed before close.", FactHeightAtLeast, "", 100, closeAt, 5000)
	testing.SkipHeights(12)
	testing.SetRealm(testing.NewUserRealm(creator))
	setPayment(0)
	uassert.AbortsWithMessage(t, cur, "market closed", func() {
		Sell(cross(cur), id, shares.Yes, 1, 1)
	})
}

func TestDisputeWithoutQuorumRefundsBothBonds(cur realm, t *testing.T) {
	creator := testutils.TestAddress("quorum-creator")
	proposer := testutils.TestAddress("quorum-proposer")
	challenger := testutils.TestAddress("quorum-challenger")
	const funding = 2_000_000
	const bond = 100_000

	testing.SetRealm(testing.NewUserRealm(creator))
	setPayment(funding)
	id := CreateJuryMarket(cross(cur), "Did it ship?", "Decide from the release report.", time.Now().Unix()+60, 5000, 60, 60, 60, 60, 2, bond)

	testing.SkipHeights(12)
	testing.SetRealm(testing.NewUserRealm(proposer))
	setPayment(bond)
	Propose(cross(cur), id, shares.ResYes, "Initial report showed YES.")
	testing.SetRealm(testing.NewUserRealm(challenger))
	setPayment(bond)
	Dispute(cross(cur), id)

	testing.SkipHeights(24)
	testing.SetRealm(testing.NewUserRealm(challenger))
	setPayment(0)
	FinalizeJury(cross(cur), id)

	bank := banker.NewReadonlyBanker()
	if get(id).result != shares.ResInvalid || bank.GetCoin(proposer, "ugnot") != bond ||
		bank.GetCoin(challenger, "ugnot") != bond {
		t.Fatal("the unsettled dispute did not return both bonds")
	}
	testing.SetRealm(testing.NewUserRealm(creator))
	if Redeem(cross(cur), id) != funding {
		t.Fatal("the creator could not redeem collateral after a quorum miss")
	}
}

func TestDecisiveInvalidReturnsChallengerBond(cur realm, t *testing.T) {
	creator := testutils.TestAddress("invalid-creator")
	challenger := testutils.TestAddress("invalid-challenger")
	jurors := []address{testutils.TestAddress("invalid-juror-one"), testutils.TestAddress("invalid-juror-two")}
	const bond int64 = 100_001
	const reason = "The record is insufficient."
	const salt = "f91e1c27419ba8ca0c59ba398801901b"

	for i, name := range []string{"invalidjurorone", "invalidjurortwo"} {
		testing.SetRealm(testing.NewCodeRealm("gno.land/r/sys/users/init"))
		if err := users.RegisterUser(cross(cur), name, jurors[i]); err != nil {
			t.Fatal(err)
		}
		testing.SetRealm(testing.NewUserRealm(jurors[i]))
		stake := chain.Coins{{"ugnot", court.JurorStake}}
		testing.IssueCoins(chain.PackageAddress(courtPath), stake)
		testing.SetOriginSend(stake)
		court.Register(cross(cur))
	}
	testing.SkipHeights(1)
	testing.SetRealm(testing.NewUserRealm(creator))
	setPayment(2_000_000)
	id := CreateJuryMarket(cross(cur), "Did the result qualify?", "An insufficient record is invalid.",
		time.Now().Unix()+60, 5000, 60, 60, 60, 60, 2, bond)
	testing.SkipHeights(12)
	testing.SetRealm(testing.NewUserRealm(creator))
	setPayment(bond)
	Propose(cross(cur), id, shares.ResYes, "The initial report supported YES.")
	testing.SetRealm(testing.NewUserRealm(challenger))
	setPayment(bond)
	Dispute(cross(cur), id)
	caseID := get(id).caseID
	setPayment(0)
	for _, juror := range jurors {
		testing.SetRealm(testing.NewUserRealm(juror))
		hash := court.CommitHashFor(caseID, juror, shares.ResInvalid, reason, salt)
		court.Commit(cross(cur), caseID, hash)
	}
	testing.SkipHeights(12)
	for _, juror := range jurors {
		testing.SetRealm(testing.NewUserRealm(juror))
		court.Reveal(cross(cur), caseID, shares.ResInvalid, reason, salt)
	}
	testing.SkipHeights(12)
	testing.SetRealm(testing.NewUserRealm(challenger))
	FinalizeJury(cross(cur), id)
	bank := banker.NewReadonlyBanker()
	if get(id).result != shares.ResInvalid || bank.GetCoin(creator, "ugnot") != 0 ||
		bank.GetCoin(challenger, "ugnot") != bond+1 ||
		bank.GetCoin(jurors[0], "ugnot") != bond/2 || bank.GetCoin(jurors[1], "ugnot") != bond/2 {
		t.Fatal("a decisive INVALID must reward the challenger and the majority")
	}
}
