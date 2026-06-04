// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
contract StelLend {
  struct Loan { address borrower; uint256 principal; uint256 fee; uint256 dueAt; bool repaid; }
  Loan[] public loans;
  mapping(address => uint256[]) private _myLoans;
  uint256 public feeRate = 100;
  address public admin;
  event Deposited(address indexed from, uint256 amount);
  event Borrowed(address indexed borrower, uint256 id, uint256 amount);
  event Repaid(uint256 indexed id);
  constructor() { admin = msg.sender; }
  function deposit() external payable { emit Deposited(msg.sender, msg.value); }
  function borrow(uint256 amount, uint256 duration) external {
    require(address(this).balance >= amount, "no liquidity");
    uint256 fee = (amount * feeRate) / 10000;
    uint256 id = loans.length;
    loans.push(Loan(msg.sender, amount, fee, block.timestamp + duration, false));
    _myLoans[msg.sender].push(id);
    payable(msg.sender).transfer(amount);
    emit Borrowed(msg.sender, id, amount);
  }
  function repay(uint256 id) external payable {
    Loan storage l = loans[id];
    require(!l.repaid && msg.sender == l.borrower && msg.value >= l.principal + l.fee, "invalid");
    l.repaid = true;
    emit Repaid(id);
  }
  function getMyLoans() external view returns (uint256[] memory) { return _myLoans[msg.sender]; }
  function totalLoans() external view returns (uint256) { return loans.length; }
  function withdrawAdmin(uint256 amount) external { require(msg.sender == admin); payable(admin).transfer(amount); }
}