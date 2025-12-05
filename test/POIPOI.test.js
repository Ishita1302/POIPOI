const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("POIPOI Stablecoin", function () {
  let oracle;
  let poipoi;
  let owner;
  let addr1;
  let addr2;

  const YEARLY_CAP = 1_000_000; // 1 million tokens
  const INITIAL_SUPPLY = ethers.parseEther("12121"); // 12,121 POI

  beforeEach(async function () {
    [owner, addr1, addr2] = await ethers.getSigners();

    // Deploy Oracle
    const Oracle = await ethers.getContractFactory("Oracle");
    oracle = await Oracle.deploy();
    await oracle.waitForDeployment();

    // Deploy POIPOI
    const POIPOI = await ethers.getContractFactory("POIPOI");
    poipoi = await POIPOI.deploy(YEARLY_CAP, await oracle.getAddress());
    await poipoi.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the correct name and symbol", async function () {
      expect(await poipoi.name()).to.equal("POIPOI");
      expect(await poipoi.symbol()).to.equal("POI");
    });

    it("Should set the correct decimals", async function () {
      expect(await poipoi.decimals()).to.equal(18);
    });

    it("Should set the correct initial supply", async function () {
      expect(await poipoi.totalSupply()).to.equal(INITIAL_SUPPLY);
    });

    it("Should assign initial supply to owner", async function () {
      expect(await poipoi.balanceOf(owner.address)).to.equal(INITIAL_SUPPLY);
    });

    it("Should set the correct yearly cap", async function () {
      const expectedCap = ethers.parseEther(YEARLY_CAP.toString());
      expect(await poipoi.yearlyCap()).to.equal(expectedCap);
    });

    it("Should set the correct oracle address", async function () {
      expect(await poipoi.oracle()).to.equal(await oracle.getAddress());
    });
  });

  describe("Transfers", function () {
    it("Should transfer tokens between accounts", async function () {
      const amount = ethers.parseEther("100");
      
      await poipoi.transfer(addr1.address, amount);
      expect(await poipoi.balanceOf(addr1.address)).to.equal(amount);
    });

    it("Should fail if sender doesn't have enough tokens", async function () {
      const amount = ethers.parseEther("100");
      
      await expect(
        poipoi.connect(addr1).transfer(owner.address, amount)
      ).to.be.revertedWith("POIPOI: insufficient balance");
    });

    it("Should emit Transfer event", async function () {
      const amount = ethers.parseEther("100");
      
      await expect(poipoi.transfer(addr1.address, amount))
        .to.emit(poipoi, "Transfer")
        .withArgs(owner.address, addr1.address, amount);
    });
  });

  describe("Allowances", function () {
    it("Should approve tokens for delegated transfer", async function () {
      const amount = ethers.parseEther("100");
      
      await poipoi.approve(addr1.address, amount);
      expect(await poipoi.allowance(owner.address, addr1.address)).to.equal(amount);
    });

    it("Should transfer tokens using allowance", async function () {
      const amount = ethers.parseEther("100");
      
      await poipoi.approve(addr1.address, amount);
      await poipoi.connect(addr1).transferFrom(owner.address, addr2.address, amount);
      
      expect(await poipoi.balanceOf(addr2.address)).to.equal(amount);
    });

    it("Should fail if allowance is exceeded", async function () {
      const amount = ethers.parseEther("100");
      
      await poipoi.approve(addr1.address, amount);
      
      await expect(
        poipoi.connect(addr1).transferFrom(owner.address, addr2.address, ethers.parseEther("200"))
      ).to.be.revertedWith("POIPOI: insufficient allowance");
    });
  });

  describe("Minting", function () {
    it("Should mint tokens when conditions are met", async function () {
      // First update oracle to allow sufficient minting
      await oracle.updateCommodityValue(ethers.parseEther("1000"));
      
      const mintAmount = 50; // 50 tokens (well under 1000 allowed)
      const initialSupply = await poipoi.totalSupply();
      
      await poipoi.mint(mintAmount);
      
      const expectedIncrease = ethers.parseEther(mintAmount.toString());
      expect(await poipoi.totalSupply()).to.equal(initialSupply + expectedIncrease);
    });

    it("Should fail if not owner", async function () {
      await expect(
        poipoi.connect(addr1).mint(100)
      ).to.be.revertedWith("POIPOI: caller is not the owner");
    });

    it("Should emit Minted event", async function () {
      // First update oracle to allow sufficient minting
      await oracle.updateCommodityValue(ethers.parseEther("1000"));
      
      const mintAmount = 50;
      const expectedAmount = ethers.parseEther(mintAmount.toString());
      
      await expect(poipoi.mint(mintAmount))
        .to.emit(poipoi, "Minted")
        .withArgs(owner.address, expectedAmount);
    });

    it("Should fail if exceeds commodity backing", async function () {
      // Oracle has default value of 60, so trying to mint more should fail
      await expect(
        poipoi.mint(100)
      ).to.be.revertedWith("POIPOI: exceeds commodity backing");
    });
  });

  describe("Burning", function () {
    it("Should burn tokens from caller's balance", async function () {
      const burnAmount = ethers.parseEther("100");
      const initialSupply = await poipoi.totalSupply();
      
      await poipoi.burn(burnAmount);
      
      expect(await poipoi.totalSupply()).to.equal(initialSupply - burnAmount);
    });

    it("Should fail if trying to burn more than balance", async function () {
      const burnAmount = ethers.parseEther("999999999");
      
      await expect(
        poipoi.burn(burnAmount)
      ).to.be.revertedWith("POIPOI: insufficient balance to burn");
    });
  });
});

describe("Oracle", function () {
  let oracle;
  let owner;
  let addr1;

  beforeEach(async function () {
    [owner, addr1] = await ethers.getSigners();

    const Oracle = await ethers.getContractFactory("Oracle");
    oracle = await Oracle.deploy();
    await oracle.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the correct owner", async function () {
      expect(await oracle.owner()).to.equal(owner.address);
    });

    it("Should have a default commodity value", async function () {
      const defaultValue = ethers.parseEther("60");
      expect(await oracle.getCommodityValue()).to.equal(defaultValue);
    });
  });

  describe("Updates", function () {
    it("Should update commodity value", async function () {
      const newValue = ethers.parseEther("75");
      
      await oracle.updateCommodityValue(newValue);
      expect(await oracle.getCommodityValue()).to.equal(newValue);
    });

    it("Should fail if not owner", async function () {
      const newValue = ethers.parseEther("75");
      
      await expect(
        oracle.connect(addr1).updateCommodityValue(newValue)
      ).to.be.revertedWith("Oracle: caller is not the owner");
    });

    it("Should emit CommodityValueUpdated event", async function () {
      const oldValue = ethers.parseEther("60");
      const newValue = ethers.parseEther("75");
      
      await expect(oracle.updateCommodityValue(newValue))
        .to.emit(oracle, "CommodityValueUpdated");
    });
  });

  describe("Data Freshness", function () {
    it("Should return true for fresh data", async function () {
      expect(await oracle.isDataFresh()).to.equal(true);
    });
  });
});

